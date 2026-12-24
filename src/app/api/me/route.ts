import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/server/prisma";
import { profileUpdateSchema } from "@/lib/validators";
import { jsonError, requireSession } from "@/lib/server/api-helpers";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  return NextResponse.json(auth.ctx);
}

export async function PATCH(req: Request) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data profil tidak valid", 400);
    }

    const { name, email, avatarUrl, currentPassword, newPassword } = parsed.data;

    const existingEmail = await prisma.user.findFirst({
      where: {
        email: email.toLowerCase(),
        id: { not: auth.ctx.user.id },
      },
    });
    if (existingEmail) {
      return jsonError("Email sudah digunakan oleh akun lain", 409);
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: auth.ctx.user.id },
    });
    if (!dbUser) {
      return jsonError("Akun tidak ditemukan", 404);
    }

    let nextPasswordHash = dbUser.passwordHash;
    if (newPassword) {
      if (!currentPassword) {
        return jsonError("Masukkan kata sandi lama untuk mengganti kata sandi", 400);
      }
      const match = await bcrypt.compare(currentPassword, dbUser.passwordHash);
      if (!match) {
        return jsonError("Kata sandi lama tidak sesuai", 400);
      }
      nextPasswordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: auth.ctx.user.id },
      data: {
        name,
        email: email.toLowerCase(),
        avatarUrl: avatarUrl === undefined ? dbUser.avatarUrl : avatarUrl,
        passwordHash: nextPasswordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Profile update error:", error);
    return jsonError("Gagal memperbarui profil", 500);
  }
}
