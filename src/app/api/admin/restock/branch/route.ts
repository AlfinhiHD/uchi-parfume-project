import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/server/prisma";
import { restockBranchSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";
import {
  computeLiterTotalMl,
  getDateKeyDDMMYY,
  validateWarehouseDeduction,
} from "@/lib/domain";
import { syncStockNotification } from "@/lib/server/notifications";

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = restockBranchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data restok cabang tidak valid", 400);
    }

    const { branchId, note, items } = parsed.data;

    const restockLog = await prisma.$transaction(async (tx) => {
      const branch = await tx.branch.findUnique({ where: { id: branchId } });
      if (!branch) {
        throw new Error("Cabang tujuan tidak ditemukan");
      }

      const productIds = Array.from(new Set(items.map((i) => i.productId)));
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, deletedAt: null },
      });
      if (products.length !== productIds.length) {
        throw new Error("Sebagian produk tidak ditemukan di gudang");
      }

      const productMap = new Map(products.map((p) => [p.id, p]));
      const restockItemsData: Array<{
        productId: string;
        productNameSnapshot: string;
        productTypeSnapshot: "LITER" | "BOTOL";
        delta100ml: number;
        delta200ml: number;
        delta250ml: number;
        deltaManualMl: number;
        deltaTotal: number;
      }> = [];

      let totalStockAdded = 0;

      for (const item of items) {
        const product = productMap.get(item.productId)!;
        const isLiter = product.type === "LITER";
        const deltaTotal = isLiter
          ? computeLiterTotalMl({
              qty100ml: item.delta100ml,
              qty200ml: item.delta200ml,
              qty250ml: item.delta250ml,
              manualMl: item.deltaManualMl,
            })
          : item.deltaBottleQty;

        const wh = await tx.warehouseStock.findUnique({
          where: { productId: product.id },
        });
        if (!wh) {
          throw new Error(`Stok gudang untuk ${product.name} tidak ditemukan`);
        }

        const validation = validateWarehouseDeduction(
          {
            qty100ml: wh.qty100ml,
            qty200ml: wh.qty200ml,
            qty250ml: wh.qty250ml,
            manualMl: wh.manualMl,
            totalStock: wh.totalStock,
          },
          {
            qty100ml: isLiter ? item.delta100ml : 0,
            qty200ml: isLiter ? item.delta200ml : 0,
            qty250ml: isLiter ? item.delta250ml : 0,
            manualMl: isLiter ? item.deltaManualMl : 0,
            deltaTotal,
          },
          product.type
        );

        if (!validation.ok) {
          throw new Error(`${product.name}: ${validation.message}`);
        }

        const whUpdated = await tx.warehouseStock.updateMany({
          where: {
            productId: product.id,
            totalStock: wh.totalStock,
          },
          data: {
            qty100ml: validation.next.qty100ml,
            qty200ml: validation.next.qty200ml,
            qty250ml: validation.next.qty250ml,
            manualMl: validation.next.manualMl,
            totalStock: validation.next.totalStock,
          },
        });

        if (whUpdated.count === 0) {
          throw new Error(`Stok gudang ${product.name} berubah, silakan ulangi`);
        }

        const existingBranchStock = await tx.branchStock.findUnique({
          where: {
            branchId_productId: {
              branchId,
              productId: product.id,
            },
          },
        });

        const br100 = (existingBranchStock?.qty100ml ?? 0) + (isLiter ? item.delta100ml : 0);
        const br200 = (existingBranchStock?.qty200ml ?? 0) + (isLiter ? item.delta200ml : 0);
        const br250 = (existingBranchStock?.qty250ml ?? 0) + (isLiter ? item.delta250ml : 0);
        const brMan = (existingBranchStock?.manualMl ?? 0) + (isLiter ? item.deltaManualMl : 0);
        const brTotal = (existingBranchStock?.totalStock ?? 0) + deltaTotal;
        const brMin = existingBranchStock?.minStock ?? product.minStockBranch;

        await tx.branchStock.upsert({
          where: {
            branchId_productId: {
              branchId,
              productId: product.id,
            },
          },
          create: {
            branchId,
            productId: product.id,
            qty100ml: br100,
            qty200ml: br200,
            qty250ml: br250,
            manualMl: brMan,
            totalStock: brTotal,
            minStock: brMin,
          },
          update: {
            qty100ml: br100,
            qty200ml: br200,
            qty250ml: br250,
            manualMl: brMan,
            totalStock: brTotal,
          },
        });

        // Re-evaluate notifications for BOTH Warehouse (just deducted) and Branch (just restocked)
        await syncStockNotification(tx, {
          productId: product.id,
          locationType: "WAREHOUSE",
          branchId: null,
          currentStock: validation.next.totalStock,
          minStock: product.minStockWarehouse,
        });

        await syncStockNotification(tx, {
          productId: product.id,
          locationType: "BRANCH",
          branchId,
          currentStock: brTotal,
          minStock: brMin,
        });

        totalStockAdded += deltaTotal;
        restockItemsData.push({
          productId: product.id,
          productNameSnapshot: product.name,
          productTypeSnapshot: product.type,
          delta100ml: isLiter ? item.delta100ml : 0,
          delta200ml: isLiter ? item.delta200ml : 0,
          delta250ml: isLiter ? item.delta250ml : 0,
          deltaManualMl: isLiter ? item.deltaManualMl : 0,
          deltaTotal,
        });
      }

      const now = new Date();
      const code = `RS-${getDateKeyDDMMYY(now)}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

      return tx.restockLog.create({
        data: {
          restockCode: code,
          targetType: "BRANCH",
          branchId,
          adminId: auth.ctx.user.id,
          totalStockAdded,
          note: note?.trim() || null,
          items: {
            create: restockItemsData,
          },
        },
        include: {
          branch: { select: { id: true, name: true } },
          admin: { select: { name: true } },
          items: true,
        },
      });
    });

    return NextResponse.json({ restockLog }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Restok cabang gagal";
    return jsonError(message, 400);
  }
}
