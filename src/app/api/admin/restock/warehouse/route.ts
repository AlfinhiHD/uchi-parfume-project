import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/server/prisma";
import { restockWarehouseSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";
import { computeLiterTotalMl, getDateKeyDDMMYY } from "@/lib/domain";
import { syncStockNotification } from "@/lib/server/notifications";

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = restockWarehouseSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data restok tidak valid", 400);
    }

    const { note, items } = parsed.data;

    const restockLog = await prisma.$transaction(async (tx) => {
      const productIds = Array.from(new Set(items.map((i) => i.productId)));
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, deletedAt: null },
        include: { warehouseStock: true },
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

        if (deltaTotal <= 0) {
          throw new Error(`Jumlah penambahan stok untuk ${product.name} harus lebih dari 0`);
        }

        const currentWh = await tx.warehouseStock.findUnique({
          where: { productId: product.id },
        });

        const next100 = (currentWh?.qty100ml ?? 0) + (isLiter ? item.delta100ml : 0);
        const next200 = (currentWh?.qty200ml ?? 0) + (isLiter ? item.delta200ml : 0);
        const next250 = (currentWh?.qty250ml ?? 0) + (isLiter ? item.delta250ml : 0);
        const nextManual = (currentWh?.manualMl ?? 0) + (isLiter ? item.deltaManualMl : 0);
        const nextTotal = (currentWh?.totalStock ?? 0) + deltaTotal;

        await tx.warehouseStock.upsert({
          where: { productId: product.id },
          create: {
            productId: product.id,
            qty100ml: next100,
            qty200ml: next200,
            qty250ml: next250,
            manualMl: nextManual,
            totalStock: nextTotal,
          },
          update: {
            qty100ml: next100,
            qty200ml: next200,
            qty250ml: next250,
            manualMl: nextManual,
            totalStock: nextTotal,
          },
        });

        await syncStockNotification(tx, {
          productId: product.id,
          locationType: "WAREHOUSE",
          branchId: null,
          currentStock: nextTotal,
          minStock: product.minStockWarehouse,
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
          targetType: "WAREHOUSE",
          branchId: null,
          adminId: auth.ctx.user.id,
          totalStockAdded,
          note: note?.trim() || null,
          items: {
            create: restockItemsData,
          },
        },
        include: {
          items: true,
          admin: { select: { name: true } },
        },
      });
    });

    return NextResponse.json({ restockLog }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Restok gudang gagal";
    return jsonError(message, 400);
  }
}
