import { NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { branchSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";

export async function GET(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const sort = searchParams.get("sort") ?? "updated_desc";

  const totalInDatabase = await prisma.branch.count();
  const branches = await prisma.branch.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { address: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy:
      sort === "name_asc"
        ? { name: "asc" }
        : sort === "name_desc"
          ? { name: "desc" }
          : { updatedAt: "desc" },
    include: {
      _count: {
        select: { staff: true, stocks: true },
      },
    },
  });

  return NextResponse.json({
    data: branches,
    totalInDatabase,
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = branchSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data cabang tidak valid", 400);
    }

    const branch = await prisma.branch.create({
      data: {
        name: parsed.data.name,
        address: parsed.data.address,
        imageUrl: parsed.data.imageUrl ?? null,
      },
    });

    return NextResponse.json({ branch }, { status: 201 });
  } catch (error) {
    console.error("Create branch error:", error);
    return jsonError("Gagal membuat cabang baru", 500);
  }
}
