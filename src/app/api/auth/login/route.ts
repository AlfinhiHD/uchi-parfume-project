import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/server/prisma";
import { setSessionCookie } from "@/lib/server/auth";
import { loginSchema } from "@/lib/validators";
import { jsonError } from "@/lib/server/api-helpers";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Input tidak valid", 400);
    }

    const { email, password, rememberMe } = parsed.data;
    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
      include: {
        branches: {
          include: {
            branch: { select: { id: true, name: true, address: true } },
          },
        },
      },
    });

    if (!user) {
      return jsonError("Email atau kata sandi salah", 401);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return jsonError("Email atau kata sandi salah", 401);
    }

    if (user.role === "KARYAWAN") {
      const assignedBranches = user.branches.map((b) => b.branch);
      if (assignedBranches.length === 0) {
        return jsonError(
          "Akun belum ditugaskan ke cabang mana pun. Hubungi Admin.",
          403
        );
      }

      const activeBranchId =
        assignedBranches.length === 1 ? assignedBranches[0].id : null;

      await setSessionCookie({
        userId: user.id,
        role: user.role,
        activeBranchId,
        rememberMe,
      });

      return NextResponse.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
        },
        branches: assignedBranches,
        activeBranchId,
        requiresBranchSelection: assignedBranches.length > 1,
        redirectTo: assignedBranches.length === 1 ? "/pos" : null,
      });
    }

    const allBranches = await prisma.branch.findMany({
      select: { id: true, name: true, address: true },
      orderBy: { name: "asc" },
    });

    const activeBranchId = allBranches[0]?.id ?? null;

    await setSessionCookie({
      userId: user.id,
      role: user.role,
      activeBranchId,
      rememberMe,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      branches: allBranches,
      activeBranchId,
      requiresBranchSelection: false,
      redirectTo: "/admin/dashboard",
    });
  } catch (error) {
    console.error("Login error:", error);
    return jsonError("Terjadi kesalahan saat masuk", 500);
  }
}
