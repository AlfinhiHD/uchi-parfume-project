import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { productSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";
import { computeLiterTotalMl } from "@/lib/domain";
import { syncStockNotification } from "@/lib/server/notifications";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const product = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: { warehouseStock: true },
  });

  if (!product) {
    return jsonError("Produk tidak ditemukan", 404);
  }

  return NextResponse.json({ product });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data produk tidak valid", 400);
    }

    const d = parsed.data;
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return jsonError("Produk tidak ditemukan", 404);
    }

    const isLiter = d.type === "LITER";
    const totalStock = isLiter
      ? computeLiterTotalMl({
          qty100ml: d.qty100ml,
          qty200ml: d.qty200ml,
          qty250ml: d.qty250ml,
          manualMl: d.manualMl,
        })
      : d.totalBottleStock;

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id },
        data: {
          name: d.name,
          type: d.type,
          imageUrl: d.imageUrl === undefined ? existing.imageUrl : d.imageUrl,
          bottleUnitLabel: isLiter ? null : d.bottleUnitLabel || "Botol",
          sellUnitMl: isLiter ? d.sellUnitMl : 1,
          buyPrice: d.buyPrice,
          sellPrice: d.sellPrice,
          minStockWarehouse: d.minStockWarehouse,
          minStockBranch: d.minStockBranch,
          warehouseStock: {
            upsert: {
              create: {
                qty100ml: isLiter ? d.qty100ml : 0,
                qty200ml: isLiter ? d.qty200ml : 0,
                qty250ml: isLiter ? d.qty250ml : 0,
                manualMl: isLiter ? d.manualMl : 0,
                totalStock,
              },
              update: {
                qty100ml: isLiter ? d.qty100ml : 0,
                qty200ml: isLiter ? d.qty200ml : 0,
                qty250ml: isLiter ? d.qty250ml : 0,
                manualMl: isLiter ? d.manualMl : 0,
                totalStock,
              },
            },
          },
        },
        include: { warehouseStock: true },
      });

      await syncStockNotification(tx, {
        productId: prod.id,
        locationType: "WAREHOUSE",
        branchId: null,
        currentStock: totalStock,
        minStock: prod.minStockWarehouse,
      });

      return prod;
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("Update warehouse product error:", error);
    return jsonError("Gagal memperbarui produk", 500);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    return jsonError("Produk tidak ditemukan", 404);
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await tx.stockNotification.updateMany({
      where: { productId: id, status: "PERLU_RESTOK" },
      data: { status: "SELESAI", resolvedAt: new Date() },
    });
  });

  return NextResponse.json({ ok: true });
}
