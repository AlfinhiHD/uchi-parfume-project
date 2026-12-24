import { NextResponse } from "next/server";
import { Prisma, ProductType } from "@prisma/client";
import { prisma } from "@/lib/server/prisma";
import { productSchema } from "@/lib/validators";
import { jsonError, requireAdminSession } from "@/lib/server/api-helpers";
import { computeLiterTotalMl } from "@/lib/domain";
import { syncStockNotification } from "@/lib/server/notifications";

export async function GET(req: Request) {
  const auth = await requireAdminSession();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const typeParam = searchParams.get("type");
  const type: ProductType = typeParam === "BOTOL" ? "BOTOL" : "LITER";
  const q = (searchParams.get("q") ?? "").trim();
  const stockStatus = searchParams.get("stockStatus") ?? "ALL"; // ALL | AMAN | MENIPIS | HABIS
  const sortBy = searchParams.get("sortBy") ?? "name";
  const sortDir = searchParams.get("sortDir") === "desc" ? "desc" : "asc";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(5, Number(searchParams.get("limit") ?? 5)));
  const all = searchParams.get("all") === "true";

  const baseWhere: Prisma.ProductWhereInput = {
    deletedAt: null,
    ...(all ? {} : { type }),
  };

  const products = await prisma.product.findMany({
    where: {
      ...baseWhere,
      ...(q
        ? {
            name: {
              contains: q,
              mode: "insensitive",
            },
          }
        : {}),
    },
    include: {
      warehouseStock: true,
    },
  });

  const totalInDatabase = await prisma.product.count({ where: baseWhere });

  let rows = products.map((p) => {
    const wh = p.warehouseStock;
    const totalStock = wh?.totalStock ?? 0;
    const status =
      totalStock <= 0
        ? "HABIS"
        : totalStock <= p.minStockWarehouse
          ? "MENIPIS"
          : "AMAN";

    return {
      id: p.id,
      name: p.name,
      type: p.type,
      imageUrl: p.imageUrl,
      bottleUnitLabel: p.bottleUnitLabel,
      sellUnitMl: p.sellUnitMl,
      buyPrice: p.buyPrice,
      sellPrice: p.sellPrice,
      minStockWarehouse: p.minStockWarehouse,
      minStockBranch: p.minStockBranch,
      qty100ml: wh?.qty100ml ?? 0,
      qty200ml: wh?.qty200ml ?? 0,
      qty250ml: wh?.qty250ml ?? 0,
      manualMl: wh?.manualMl ?? 0,
      totalStock,
      stockStatus: status,
      updatedAt: p.updatedAt,
    };
  });

  if (stockStatus !== "ALL") {
    rows = rows.filter((r) => r.stockStatus === stockStatus);
  }

  rows.sort((a, b) => {
    let cmp = 0;
    if (sortBy === "totalStock") cmp = a.totalStock - b.totalStock;
    else if (sortBy === "sellPrice") cmp = a.sellPrice - b.sellPrice;
    else if (sortBy === "updatedAt")
      cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
    else cmp = a.name.localeCompare(b.name, "id");

    return sortDir === "desc" ? -cmp : cmp;
  });

  if (all) {
    return NextResponse.json({ data: rows });
  }

  const total = rows.length;
  const paged = rows.slice((page - 1) * limit, page * limit);

  return NextResponse.json({
    data: paged,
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
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Data produk tidak valid", 400);
    }

    const d = parsed.data;
    const isLiter = d.type === "LITER";
    const totalStock = isLiter
      ? computeLiterTotalMl({
          qty100ml: d.qty100ml,
          qty200ml: d.qty200ml,
          qty250ml: d.qty250ml,
          manualMl: d.manualMl,
        })
      : d.totalBottleStock;

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: d.name,
          type: d.type,
          imageUrl: d.imageUrl ?? null,
          bottleUnitLabel: isLiter ? null : d.bottleUnitLabel || "Botol",
          sellUnitMl: isLiter ? d.sellUnitMl : 1,
          buyPrice: d.buyPrice,
          sellPrice: d.sellPrice,
          minStockWarehouse: d.minStockWarehouse,
          minStockBranch: d.minStockBranch,
          warehouseStock: {
            create: {
              qty100ml: isLiter ? d.qty100ml : 0,
              qty200ml: isLiter ? d.qty200ml : 0,
              qty250ml: isLiter ? d.qty250ml : 0,
              manualMl: isLiter ? d.manualMl : 0,
              totalStock,
            },
          },
        },
        include: { warehouseStock: true },
      });

      await syncStockNotification(tx, {
        productId: created.id,
        locationType: "WAREHOUSE",
        branchId: null,
        currentStock: totalStock,
        minStock: created.minStockWarehouse,
      });

      return created;
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Create warehouse product error:", error);
    return jsonError("Gagal menambahkan produk gudang", 500);
  }
}
