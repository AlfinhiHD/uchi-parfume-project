import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { jsonError, requireSession } from "@/lib/server/api-helpers";

export async function GET(req: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const requestedBranchId = searchParams.get("branchId");
  const q = (searchParams.get("q") ?? "").trim();
  const type = searchParams.get("type") ?? "ALL";
  const sort = searchParams.get("sort") ?? "bestseller";

  const branchId =
    auth.ctx.user.role === "ADMIN"
      ? requestedBranchId || auth.ctx.activeBranchId || auth.ctx.branches[0]?.id
      : auth.ctx.activeBranchId;

  if (!branchId) {
    return jsonError("Silakan pilih cabang aktif terlebih dahulu", 400);
  }

  if (
    auth.ctx.user.role === "KARYAWAN" &&
    !auth.ctx.branches.some((b) => b.id === branchId)
  ) {
    return jsonError("Tidak memiliki akses ke cabang ini", 403);
  }

  const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    select: { id: true, name: true, address: true },
  });

  if (!branch) {
    return jsonError("Cabang tidak ditemukan", 404);
  }

  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      ...(type === "LITER" || type === "BOTOL" ? { type } : {}),
      ...(q
        ? {
            name: {
              contains: q,
              mode: "insensitive",
            },
          }
        : {}),
    },
    include: {
      branchStocks: {
        where: { branchId },
      },
      transactionItems: {
        where: {
          transaction: { branchId },
        },
        select: { quantity: true },
      },
    },
  });

  const items = products.map((p) => {
    const stock = p.branchStocks[0];
    const soldCount = p.transactionItems.reduce((sum, item) => sum + item.quantity, 0);
    return {
      id: p.id,
      name: p.name,
      type: p.type,
      imageUrl: p.imageUrl,
      bottleUnitLabel: p.bottleUnitLabel,
      sellUnitMl: p.sellUnitMl,
      sellPrice: p.sellPrice,
      totalStock: stock?.totalStock ?? 0,
      minStock: stock?.minStock ?? p.minStockBranch,
      soldCount,
    };
  });

  items.sort((a, b) => {
    // Out-of-stock cards sink gracefully to bottom within sort unless sorting alphabetically
    if (sort === "name_asc") {
      return a.name.localeCompare(b.name, "id");
    }
    if (sort === "stock_desc") {
      return b.totalStock - a.totalStock || a.name.localeCompare(b.name, "id");
    }
    // bestseller (default per SPEC)
    return b.soldCount - a.soldCount || b.totalStock - a.totalStock;
  });

  return NextResponse.json({
    branch,
    products: items,
  });
}
