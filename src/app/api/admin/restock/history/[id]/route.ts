import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const log = await prisma.restockLog.findUnique({
    where: { id },
    include: {
      branch: { select: { id: true, name: true, address: true } },
      admin: { select: { id: true, name: true } },
      items: true,
    },
  });

  if (!log) {
    return jsonError("Riwayat restok tidak ditemukan", 404);
  }

  return NextResponse.json({ restockLog: log });
}
