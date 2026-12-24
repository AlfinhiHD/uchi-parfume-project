import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/server/prisma";
import { createEmployeeSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";
import { summarizeBranchNames } from "@/lib/domain";

export async function GET(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const branchId = searchParams.get("branchId") ?? "ALL"; // ALL | FREELANCE | <uuid>
  const sort = searchParams.get("sort") ?? "created_desc";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(5, Number(searchParams.get("limit") ?? 5)));

  const allBranches = await prisma.branch.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const totalBranchesCount = allBranches.length;

  // STRICT RULE (SPEC.md 4.8): NEVER include ADMIN accounts in Karyawan table!
  const baseWhere: Prisma.UserWhereInput = {
    role: "KARYAWAN",
    deletedAt: null,
  };

  const where: Prisma.UserWhereInput = {
    ...baseWhere,
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(branchId !== "ALL" && branchId !== "FREELANCE"
      ? {
          branches: {
            some: { branchId },
          },
        }
      : {}),
  };

  const orderBy: Prisma.UserOrderByWithRelationInput =
    sort === "created_asc"
      ? { createdAt: "asc" }
      : sort === "updated_desc"
        ? { updatedAt: "desc" }
        : sort === "updated_asc"
          ? { updatedAt: "asc" }
          : { createdAt: "desc" };

  const [totalInDatabase, employees] = await Promise.all([
    prisma.user.count({ where: baseWhere }),
    prisma.user.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        branches: {
          include: {
            branch: { select: { id: true, name: true } },
          },
        },
      },
    }),
  ]);

  let formatted = employees.map((emp) => {
    const branchList = emp.branches.map((b) => b.branch);
    const summary = summarizeBranchNames(branchList, totalBranchesCount);
    return {
      id: emp.id,
      name: emp.name,
      email: emp.email,
      avatarUrl: emp.avatarUrl,
      createdAt: emp.createdAt,
      updatedAt: emp.updatedAt,
      branches: branchList,
      branchSummary: summary.label,
      isAllBranches: summary.isAll,
    };
  });

  if (branchId === "FREELANCE") {
    formatted = formatted.filter((e) => e.isAllBranches);
  }

  const total = formatted.length;
  const paged = formatted.slice((page - 1) * limit, page * limit);

  return NextResponse.json({
    data: paged,
    branches: allBranches,
    meta: {
      page,
      limit,
      total,
      totalInDatabase,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data karyawan tidak valid", 400);
    }

    const d = parsed.data;
    const emailLower = d.email.toLowerCase();

    const exists = await prisma.user.findFirst({ where: { email: emailLower } });
    if (exists) {
      return jsonError("Email sudah terdaftar", 409);
    }

    const targetBranchIds = d.allBranches
      ? (await prisma.branch.findMany({ select: { id: true } })).map((b) => b.id)
      : Array.from(new Set(d.branchIds));

    if (targetBranchIds.length === 0) {
      return jsonError("Belum ada cabang tersedia untuk ditugaskan", 400);
    }

    const passwordHash = await bcrypt.hash(d.password, 10);

    const created = await prisma.user.create({
      data: {
        name: d.name,
        email: emailLower,
        passwordHash,
        role: "KARYAWAN",
        branches: {
          create: targetBranchIds.map((branchId) => ({ branchId })),
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ employee: created }, { status: 201 });
  } catch (error) {
    console.error("Create employee error:", error);
    return jsonError("Gagal menambah karyawan", 500);
  }
}
