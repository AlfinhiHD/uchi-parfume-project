import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { checkoutSchema } from "@/lib/validators";
import { jsonError, requireSession } from "@/lib/server/api-helpers";
import {
  deductLiterStock,
  formatCashierDisplayName,
  formatOrderCode,
  getDateKeyDDMMYY,
} from "@/lib/domain";
import { syncStockNotification } from "@/lib/server/notifications";

export async function POST(req: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data checkout tidak valid", 400);
    }

    const { branchId, items, discountAmount, taxPercent } = parsed.data;

    if (
      auth.ctx.user.role === "KARYAWAN" &&
      branchId !== auth.ctx.activeBranchId
    ) {
      return jsonError("Anda hanya dapat melakukan transaksi pada cabang aktif Anda", 403);
    }

    if (!auth.ctx.branches.some((b) => b.id === branchId)) {
      return jsonError("Cabang tidak valid untuk akun Anda", 403);
    }

    // Consolidate duplicate productIds in cart
    const qtyByProduct = new Map<string, number>();
    for (const item of items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
    }
    const productIds = Array.from(qtyByProduct.keys());

    const result = await prisma.$transaction(async (tx) => {
      const branch = await tx.branch.findUnique({ where: { id: branchId } });
      if (!branch) {
        throw new Error("Cabang tidak ditemukan");
      }

      const products = await tx.product.findMany({
        where: { id: { in: productIds }, deletedAt: null },
        include: {
          branchStocks: { where: { branchId } },
        },
      });

      if (products.length !== productIds.length) {
        throw new Error("Sebagian produk tidak ditemukan atau sudah dihapus");
      }

      const productMap = new Map(products.map((p) => [p.id, p]));
      const lineItems: Array<{
        productId: string;
        productNameSnapshot: string;
        productTypeSnapshot: "LITER" | "BOTOL";
        unitSizeSnapshot: number;
        quantity: number;
        unitPrice: number;
        lineTotal: number;
      }> = [];

      let subtotal = 0;
      let totalItems = 0;

      for (const productId of productIds) {
        const product = productMap.get(productId)!;
        const quantity = qtyByProduct.get(productId)!;
        const stock = product.branchStocks[0];
        const unitSize = product.type === "LITER" ? product.sellUnitMl : 1;
        const deductAmount = quantity * unitSize;
        const currentTotal = stock?.totalStock ?? 0;

        if (!stock || currentTotal < deductAmount) {
          const unitLabel = product.type === "LITER" ? "ml" : "botol";
          throw new Error(
            `Stok ${product.name} di ${branch.name} tidak cukup (tersedia ${currentTotal} ${unitLabel}, butuh ${deductAmount} ${unitLabel})`
          );
        }

        const nextStock =
          product.type === "LITER"
            ? deductLiterStock(
                {
                  qty100ml: stock.qty100ml,
                  qty200ml: stock.qty200ml,
                  qty250ml: stock.qty250ml,
                  manualMl: stock.manualMl,
                  totalStock: stock.totalStock,
                },
                deductAmount
              )
            : {
                qty100ml: 0,
                qty200ml: 0,
                qty250ml: 0,
                manualMl: 0,
                totalStock: stock.totalStock - deductAmount,
              };

        const updated = await tx.branchStock.updateMany({
          where: {
            id: stock.id,
            totalStock: stock.totalStock,
          },
          data: {
            qty100ml: nextStock.qty100ml,
            qty200ml: nextStock.qty200ml,
            qty250ml: nextStock.qty250ml,
            manualMl: nextStock.manualMl,
            totalStock: nextStock.totalStock,
          },
        });

        if (updated.count === 0) {
          throw new Error(`Stok ${product.name} berubah oleh kasir lain, silakan coba lagi`);
        }

        await syncStockNotification(tx, {
          productId: product.id,
          locationType: "BRANCH",
          branchId,
          currentStock: nextStock.totalStock,
          minStock: stock.minStock,
        });

        const lineTotal = product.sellPrice * quantity;
        subtotal += lineTotal;
        totalItems += quantity;

        lineItems.push({
          productId: product.id,
          productNameSnapshot: product.name,
          productTypeSnapshot: product.type,
          unitSizeSnapshot: unitSize,
          quantity,
          unitPrice: product.sellPrice,
          lineTotal,
        });
      }

      const appliedDiscount = Math.min(subtotal, Math.max(0, discountAmount));
      const taxableBase = Math.max(0, subtotal - appliedDiscount);
      const taxAmount = Math.round((taxableBase * Math.max(0, taxPercent)) / 100);
      const totalAmount = taxableBase + taxAmount;

      const now = new Date();
      const dateKey = getDateKeyDDMMYY(now);
      const seqRow = await tx.dailyOrderSequence.upsert({
        where: { dateKey },
        update: { lastSeq: { increment: 1 } },
        create: { dateKey, lastSeq: 1 },
      });

      const orderCode = formatOrderCode(now, seqRow.lastSeq, totalItems);
      const cashierDisplayName = formatCashierDisplayName(
        auth.ctx.user.name,
        auth.ctx.user.role
      );

      const transaction = await tx.transaction.create({
        data: {
          orderCode,
          branchId,
          cashierId: auth.ctx.user.id,
          cashierDisplayName,
          totalItems,
          subtotal,
          discountAmount: appliedDiscount,
          taxAmount,
          totalAmount,
          items: {
            create: lineItems,
          },
        },
        include: {
          branch: { select: { id: true, name: true, address: true } },
          items: true,
        },
      });

      return transaction;
    });

    return NextResponse.json({ transaction: result }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Transaksi gagal diproses";
    return jsonError(message, 400);
  }
}
