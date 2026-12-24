import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/server/prisma";
import { requireAdminSession } from "@/lib/server/api-helpers";

export async function GET(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") === "SELESAI" ? "SELESAI" : "PERLU_RESTOK";
  const type = searchParams.get("type") ?? "ALL"; // ALL | LITER | BOTOL
  const location = searchParams.get("location") ?? "ALL"; // ALL | WAREHOUSE | branchId
  const date = searchParams.get("date") ?? "";
  const q = (searchParams.get("q") ?? "").trim();
  const sortBy = searchParams.get("sortBy") ?? "triggeredAt";
  const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(5, Number(searchParams.get("limit") ?? 5)));

  const baseWhere: Prisma.StockNotificationWhereInput = { status };

  let dateFilter: Prisma.DateTimeFilter | undefined;
  if (date) {
    dateFilter = {
      gte: new Date(`${date}T00:00:00`),
      lte: new Date(`${date}T23:59:59.999`),
    };
  }

  const where: Prisma.StockNotificationWhereInput = {
    ...baseWhere,
    ...(type === "LITER" || type === "BOTOL"
      ? { product: { type } }
      : {}),
    ...(location === "WAREHOUSE"
      ? { locationType: "WAREHOUSE" }
      : location !== "ALL"
        ? { locationType: "BRANCH", branchId: location }
        : {}),
    ...(dateFilter ? { triggeredAt: dateFilter } : {}),
    ...(q
      ? {
          product: {
            name: { contains: q, mode: "insensitive" },
          },
        }
      : {}),
  };

  const orderBy: Prisma.StockNotificationOrderByWithRelationInput =
    sortBy === "minStockThreshold"
      ? { minStockThreshold: sortDir }
      : { triggeredAt: sortDir };

  const [totalInDatabase, total, rows, activeCount] = await Promise.all([
    prisma.stockNotification.count({ where: baseWhere }),
    prisma.stockNotification.count({ where }),
    prisma.stockNotification.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        product: { select: { id: true, name: true, type: true } },
        branch: { select: { id: true, name: true } },
      },
    }),
    prisma.stockNotification.count({ where: { status: "PERLU_RESTOK" } }),
  ]);

  return NextResponse.json({
    data: rows,
    activeCount,
    meta: {
      page,
      limit,
      total,
      totalInDatabase,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function PATCH() {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  await prisma.stockNotification.updateMany({
    where: { status: "PERLU_RESTOK", isRead: false },
    data: { isRead: true },
  });

  return NextResponse.json({ ok: true });
}
