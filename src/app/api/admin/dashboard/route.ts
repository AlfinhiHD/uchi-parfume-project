import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { requireAdminSession } from "@/lib/server/api-helpers";

export async function GET(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const branchId = searchParams.get("branchId") || undefined;
  const period = searchParams.get("period") || "month";

  const now = new Date();
  let startDate: Date | undefined;
  if (period === "today") {
    startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0);
  } else if (period === "week") {
    startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 7);
    startDate.setHours(0, 0, 0, 0);
  } else if (period === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const txWhere = {
    ...(branchId ? { branchId } : {}),
    ...(startDate ? { createdAt: { gte: startDate } } : {}),
  };

  const [
    salesAgg,
    txByBranch,
    branches,
    topItemsRaw,
    activeAlerts,
    activeAlertCount,
    warehouseTotals,
  ] = await Promise.all([
    prisma.transaction.aggregate({
      where: txWhere,
      _sum: { totalAmount: true, totalItems: true },
      _count: { id: true },
    }),
    prisma.transaction.groupBy({
      by: ["branchId"],
      where: txWhere,
      _count: { id: true },
      _sum: { totalAmount: true },
    }),
    prisma.branch.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.transactionItem.groupBy({
      by: ["productId", "productNameSnapshot", "productTypeSnapshot"],
      where: {
        transaction: txWhere,
      },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.stockNotification.findMany({
      where: { status: "PERLU_RESTOK" },
      orderBy: { triggeredAt: "desc" },
      take: 5,
      include: {
        product: { select: { id: true, name: true, type: true } },
        branch: { select: { id: true, name: true } },
      },
    }),
    prisma.stockNotification.count({
      where: { status: "PERLU_RESTOK" },
    }),
    prisma.warehouseStock.findMany({
      where: { product: { deletedAt: null } },
      include: { product: { select: { type: true } } },
    }),
  ]);

  const branchNameMap = new Map(branches.map((b) => [b.id, b.name]));

  const topProductIds = topItemsRaw.map((t) => t.productId);
  const topStocks = await prisma.product.findMany({
    where: { id: { in: topProductIds } },
    include: {
      warehouseStock: true,
      branchStocks: branchId ? { where: { branchId } } : false,
    },
  });
  const stockMap = new Map(topStocks.map((s) => [s.id, s]));

  const topProducts = topItemsRaw.map((t, index) => {
    const prod = stockMap.get(t.productId);
    const remainingStock = branchId
      ? prod?.branchStocks[0]?.totalStock ?? 0
      : prod?.warehouseStock?.totalStock ?? 0;

    return {
      rank: index + 1,
      productId: t.productId,
      name: t.productNameSnapshot,
      type: t.productTypeSnapshot,
      soldQty: t._sum.quantity ?? 0,
      revenue: t._sum.lineTotal ?? 0,
      remainingStock,
    };
  });

  const totalWarehouseMl = warehouseTotals
    .filter((w) => w.product.type === "LITER")
    .reduce((sum, w) => sum + w.totalStock, 0);
  const totalWarehouseBottles = warehouseTotals
    .filter((w) => w.product.type === "BOTOL")
    .reduce((sum, w) => sum + w.totalStock, 0);

  return NextResponse.json({
    kpi: {
      revenue: salesAgg._sum.totalAmount ?? 0,
      totalTransactions: salesAgg._count.id ?? 0,
      totalItemsSold: salesAgg._sum.totalItems ?? 0,
      activeAlertCount,
      totalWarehouseMl,
      totalWarehouseBottles,
      branchBreakdown: txByBranch.map((b) => ({
        branchId: b.branchId,
        branchName: branchNameMap.get(b.branchId) ?? "Cabang",
        transactions: b._count.id,
        revenue: b._sum.totalAmount ?? 0,
      })),
    },
    topProducts,
    lowStockAlerts: activeAlerts,
    branches,
  });
}
