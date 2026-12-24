import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { requireSession } from "@/lib/server/api-helpers";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  if (auth.ctx.user.role === "ADMIN") {
    const [activeCount, unreadCount, recent] = await Promise.all([
      prisma.stockNotification.count({ where: { status: "PERLU_RESTOK" } }),
      prisma.stockNotification.count({
        where: { status: "PERLU_RESTOK", isRead: false },
      }),
      prisma.stockNotification.findMany({
        where: { status: "PERLU_RESTOK" },
        orderBy: { triggeredAt: "desc" },
        take: 6,
        include: {
          product: { select: { id: true, name: true, type: true } },
          branch: { select: { id: true, name: true } },
        },
      }),
    ]);

    return NextResponse.json({ activeCount, unreadCount, recent });
  }

  // Karyawan sees low-stock alerts only for their active branch
  const branchId = auth.ctx.activeBranchId;
  if (!branchId) {
    return NextResponse.json({ activeCount: 0, unreadCount: 0, recent: [] });
  }

  const [activeCount, recent] = await Promise.all([
    prisma.stockNotification.count({
      where: { status: "PERLU_RESTOK", locationType: "BRANCH", branchId },
    }),
    prisma.stockNotification.findMany({
      where: { status: "PERLU_RESTOK", locationType: "BRANCH", branchId },
      orderBy: { triggeredAt: "desc" },
      take: 5,
      include: {
        product: { select: { id: true, name: true, type: true } },
        branch: { select: { id: true, name: true } },
      },
    }),
  ]);

  return NextResponse.json({ activeCount, unreadCount: activeCount, recent });
}
