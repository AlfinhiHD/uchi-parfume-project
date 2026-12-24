import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/server/prisma";
import { updateEmployeeSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const emp = await prisma.user.findFirst({
    where: { id, role: "KARYAWAN", deletedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      createdAt: true,
      updatedAt: true,
      branches: {
        include: { branch: { select: { id: true, name: true } } },
      },
    },
  });

  if (!emp) {
    return jsonError("Karyawan tidak ditemukan", 404);
  }

  return NextResponse.json({
    employee: {
      ...emp,
      branches: emp.branches.map((b) => b.branch),
    },
  });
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
    const parsed = updateEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data karyawan tidak valid", 400);
    }

    const existing = await prisma.user.findFirst({
      where: { id, role: "KARYAWAN", deletedAt: null },
    });
    if (!existing) {
      return jsonError("Karyawan tidak ditemukan", 404);
    }

    const d = parsed.data;
    const emailLower = d.email.toLowerCase();
    const duplicate = await prisma.user.findFirst({
      where: { email: emailLower, id: { not: id } },
    });
    if (duplicate) {
      return jsonError("Email sudah digunakan akun lain", 409);
    }

    const targetBranchIds = d.allBranches
      ? (await prisma.branch.findMany({ select: { id: true } })).map((b) => b.id)
      : Array.from(new Set(d.branchIds));

    if (targetBranchIds.length === 0) {
      return jsonError("Pilih minimal 1 cabang", 400);
    }

    const nextPasswordHash = d.password
      ? await bcrypt.hash(d.password, 10)
      : existing.passwordHash;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.userBranch.deleteMany({ where: { userId: id } });
      return tx.user.update({
        where: { id },
        data: {
          name: d.name,
          email: emailLower,
          passwordHash: nextPasswordHash,
          branches: {
            create: targetBranchIds.map((branchId) => ({ branchId })),
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          updatedAt: true,
        },
      });
    });

    return NextResponse.json({ employee: updated });
  } catch (error) {
    console.error("Update employee error:", error);
    return jsonError("Gagal memperbarui karyawan", 500);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.user.findFirst({
    where: { id, role: "KARYAWAN", deletedAt: null },
  });
  if (!existing) {
    return jsonError("Karyawan tidak ditemukan", 404);
  }

  await prisma.user.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
