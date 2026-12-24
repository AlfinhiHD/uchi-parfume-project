import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { jsonError, requireSession } from "@/lib/server/api-helpers";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: {
      branch: { select: { id: true, name: true, address: true } },
      items: true,
    },
  });

  if (!transaction) {
    return jsonError("Transaksi tidak ditemukan", 404);
  }

  if (
    auth.ctx.user.role === "KARYAWAN" &&
    transaction.branchId !== auth.ctx.activeBranchId
  ) {
    return jsonError("Anda tidak berhak melihat transaksi cabang lain", 403);
  }

  return NextResponse.json({ transaction });
}
