import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/server/prisma";
import { jsonError, requireSession } from "@/lib/server/api-helpers";

function getPeriodBounds(period: string, from?: string | null, to?: string | null) {
  const now = new Date();
  if (period === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { gte: start, lte: now };
  }
  if (period === "week") {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return { gte: start, lte: now };
  }
  if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { gte: start, lte: now };
  }
  if (period === "custom" && (from || to)) {
    const range: Prisma.DateTimeFilter = {};
    if (from) range.gte = new Date(`${from}T00:00:00`);
    if (to) range.lte = new Date(`${to}T23:59:59.999`);
    return range;
  }
  return undefined;
}

export async function GET(req: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const branchIdParam = searchParams.get("branchId") ?? "";
  const period = searchParams.get("period") ?? "all";
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const sortBy = searchParams.get("sortBy") ?? "createdAt";
  const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(5, Number(searchParams.get("limit") ?? 5)));

  const isAdmin = auth.ctx.user.role === "ADMIN";
  const scopedBranchId = isAdmin
    ? branchIdParam || undefined
    : auth.ctx.activeBranchId ?? undefined;

  if (!isAdmin && !scopedBranchId) {
    return jsonError("Cabang aktif tidak ditemukan", 400);
  }

  const createdAtFilter = getPeriodBounds(period, from, to);

  const baseWhere: Prisma.TransactionWhereInput = {
    ...(scopedBranchId ? { branchId: scopedBranchId } : {}),
  };

  const where: Prisma.TransactionWhereInput = {
    ...baseWhere,
    ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
    ...(q
      ? {
          OR: [
            { orderCode: { contains: q, mode: "insensitive" } },
            { cashierDisplayName: { contains: q, mode: "insensitive" } },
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

  const orderBy: Prisma.TransactionOrderByWithRelationInput =
    sortBy === "totalAmount" ? { totalAmount: sortDir } : { createdAt: sortDir };

  const [totalInScope, filteredTotal, rows] = await Promise.all([
    prisma.transaction.count({ where: baseWhere }),
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        branch: { select: { id: true, name: true, address: true } },
        items: true,
      },
    }),
  ]);

  return NextResponse.json({
    data: rows,
    meta: {
      page,
      limit,
      total: filteredTotal,
      totalInDatabase: totalInScope,
      totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
    },
  });
}
