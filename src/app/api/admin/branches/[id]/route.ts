import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { branchSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const branch = await prisma.branch.findUnique({
    where: { id },
    include: {
      staff: {
        where: { user: { deletedAt: null, role: "KARYAWAN" } },
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
        },
      },
      stocks: {
        where: { product: { deletedAt: null } },
        include: {
          product: true,
        },
        orderBy: { product: { name: "asc" } },
      },
    },
  });

  if (!branch) {
    return jsonError("Cabang tidak ditemukan", 404);
  }

  return NextResponse.json({ branch });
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
    const parsed = branchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data cabang tidak valid", 400);
    }

    const existing = await prisma.branch.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Cabang tidak ditemukan", 404);
    }

    const branch = await prisma.branch.update({
      where: { id },
      data: {
        name: parsed.data.name,
        address: parsed.data.address,
        imageUrl: parsed.data.imageUrl === undefined ? existing.imageUrl : parsed.data.imageUrl,
      },
    });

    return NextResponse.json({ branch });
  } catch (error) {
    console.error("Update branch error:", error);
    return jsonError("Gagal memperbarui cabang", 500);
  }
}
