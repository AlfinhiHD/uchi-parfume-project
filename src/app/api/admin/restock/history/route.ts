import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/server/prisma";
import { requireAdminSession } from "@/lib/server/api-helpers";

export async function GET(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const location = searchParams.get("location") ?? "ALL"; // ALL | WAREHOUSE | branchId
  const period = searchParams.get("period") ?? "all";
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const sortBy = searchParams.get("sortBy") ?? "createdAt";
  const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(5, Number(searchParams.get("limit") ?? 5)));

  const now = new Date();
  let dateFilter: Prisma.DateTimeFilter | undefined;
  if (period === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    dateFilter = { gte: start, lte: now };
  } else if (period === "week") {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    dateFilter = { gte: start, lte: now };
  } else if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    dateFilter = { gte: start, lte: now };
  } else if (period === "custom" && (from || to)) {
    dateFilter = {};
    if (from) dateFilter.gte = new Date(`${from}T00:00:00`);
    if (to) dateFilter.lte = new Date(`${to}T23:59:59.999`);
  }

  const where: Prisma.RestockLogWhereInput = {
    ...(location === "WAREHOUSE"
      ? { targetType: "WAREHOUSE" }
      : location !== "ALL"
        ? { targetType: "BRANCH", branchId: location }
        : {}),
    ...(dateFilter ? { createdAt: dateFilter } : {}),
    ...(q
      ? {
          OR: [
            { restockCode: { contains: q, mode: "insensitive" } },
            { admin: { name: { contains: q, mode: "insensitive" } } },
            {
              items: {
                some: {
                  productNameSnapshot: { contains: q, mode: "insensitive" },
                },
              },
            },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.RestockLogOrderByWithRelationInput =
    sortBy === "totalStockAdded"
      ? { totalStockAdded: sortDir }
      : { createdAt: sortDir };

  const [totalInDatabase, total, rows] = await Promise.all([
    prisma.restockLog.count(),
    prisma.restockLog.count({ where }),
    prisma.restockLog.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        branch: { select: { id: true, name: true } },
        admin: { select: { id: true, name: true } },
        items: true,
      },
    }),
  ]);

  return NextResponse.json({
    data: rows,
    meta: {
      page,
      limit,
      total,
      totalInDatabase,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}
