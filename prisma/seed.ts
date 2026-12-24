import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, ProductType } from "@prisma/client";
import { computeLiterTotalMl, formatOrderCode, getDateKeyDDMMYY } from "../src/lib/domain";

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log("Database already seeded, skipping.");
    return;
  }

  console.log("Seeding UCHI Parfume database...");

  const adminPass = await bcrypt.hash("Admin123!", 10);
  const staffPass = await bcrypt.hash("Kasir123!", 10);

  const [admin, kasirFrisda, kasirJuan, kasirSalsa, kasirRaka, kasirNadia, kasirDimas] =
    await Promise.all([
      prisma.user.create({
        data: {
          name: "Alfin Hajid Dhia",
          email: "admin@uchiparfume.id",
          passwordHash: adminPass,
          role: "ADMIN",
          avatarUrl: "/images/avatar.jpg",
        },
      }),
      prisma.user.create({
        data: {
          name: "Frisda Dita Isnaini",
          email: "frisda@uchiparfume.id",
          passwordHash: staffPass,
          role: "KARYAWAN",
          avatarUrl: "/images/avatar.jpg",
        },
      }),
      prisma.user.create({
        data: {
          name: "Juan Azhar",
          email: "juan@uchiparfume.id",
          passwordHash: staffPass,
          role: "KARYAWAN",
        },
      }),
      prisma.user.create({
        data: {
          name: "Salsabila Putri",
          email: "salsa@uchiparfume.id",
          passwordHash: staffPass,
          role: "KARYAWAN",
        },
      }),
      prisma.user.create({
        data: {
          name: "Raka Pratama",
          email: "raka@uchiparfume.id",
          passwordHash: staffPass,
          role: "KARYAWAN",
        },
      }),
      prisma.user.create({
        data: {
          name: "Nadia Kusuma",
          email: "nadia@uchiparfume.id",
          passwordHash: staffPass,
          role: "KARYAWAN",
        },
      }),
      prisma.user.create({
        data: {
          name: "Dimas Saputra",
          email: "dimas@uchiparfume.id",
          passwordHash: staffPass,
          role: "KARYAWAN",
        },
      }),
    ]);

  const [branchBanjarnegara, branchMandiraja, branchSurabaya, branchPurwokerto] =
    await Promise.all([
      prisma.branch.create({
        data: {
          name: "Uchi Banjarnegara",
          address: "Jl. Pemuda No. 45, Kutabanjarnegara, Banjarnegara",
          imageUrl: "/images/branches/banjarnegara.jpg",
        },
      }),
      prisma.branch.create({
        data: {
          name: "Uchi Mandiraja",
          address: "Jl. Raya Mandiraja Km 12, Mandiraja, Banjarnegara",
          imageUrl: "/images/branches/mandiraja.jpg",
        },
      }),
      prisma.branch.create({
        data: {
          name: "Surabaya Wangi",
          address: "Jl. Rungkut Madya No. 88, Rungkut, Surabaya",
          imageUrl: "/images/branches/surabaya.jpg",
        },
      }),
      prisma.branch.create({
        data: {
          name: "Purwokerto Perfume",
          address: "Rita Supermall Lt. 1, Jl. Jend. Soedirman, Purwokerto",
          imageUrl: "/images/branches/purwokerto.jpg",
        },
      }),
    ]);

  const allBranches = [
    branchBanjarnegara,
    branchMandiraja,
    branchSurabaya,
    branchPurwokerto,
  ];

  // Assign staff branches (1 branch, multi-branch, and Semua Cabang/Freelance)
  await prisma.userBranch.createMany({
    data: [
      { userId: kasirFrisda.id, branchId: branchBanjarnegara.id },
      { userId: kasirFrisda.id, branchId: branchMandiraja.id },
      { userId: kasirJuan.id, branchId: branchPurwokerto.id },
      ...allBranches.map((b) => ({ userId: kasirSalsa.id, branchId: b.id })),
      { userId: kasirRaka.id, branchId: branchSurabaya.id },
      { userId: kasirNadia.id, branchId: branchBanjarnegara.id },
      { userId: kasirNadia.id, branchId: branchPurwokerto.id },
      { userId: kasirDimas.id, branchId: branchMandiraja.id },
    ],
  });

  const seedProducts: Array<{
    name: string;
    type: ProductType;
    imageUrl: string | null;
    bottleUnitLabel?: string;
    sellUnitMl: number;
    buyPrice: number;
    sellPrice: number;
    minW: number;
    minB: number;
    wh: { q100: number; q200: number; q250: number; manual: number; bottle: number };
    branchStockOverrides?: Record<
      string,
      { q100: number; q200: number; q250: number; manual: number; bottle: number }
    >;
  }> = [
    {
      name: "Al. Black Flower",
      type: "LITER",
      imageUrl: "/images/products/black-flower.jpg",
      sellUnitMl: 100,
      buyPrice: 12000,
      sellPrice: 25000,
      minW: 1000,
      minB: 500,
      wh: { q100: 6, q200: 5, q250: 4, manual: 400, bottle: 0 },
      branchStockOverrides: {
        [branchBanjarnegara.id]: { q100: 4, q200: 2, q250: 0, manual: 200, bottle: 0 }, // 1000 ml
        [branchMandiraja.id]: { q100: 2, q200: 0, q250: 0, manual: 100, bottle: 0 }, // 300 ml -> LOW STOCK ALERT
      },
    },
    {
      name: "1 Directions",
      type: "LITER",
      imageUrl: "/images/products/one-directions.jpg",
      sellUnitMl: 100,
      buyPrice: 15000,
      sellPrice: 30000,
      minW: 1000,
      minB: 500,
      wh: { q100: 8, q200: 6, q250: 4, manual: 500, bottle: 0 },
      branchStockOverrides: {
        [branchBanjarnegara.id]: { q100: 5, q200: 5, q250: 4, manual: 0, bottle: 0 }, // 2500 ml
      },
    },
    {
      name: "A. Adilond",
      type: "LITER",
      imageUrl: "/images/products/adilond.jpg",
      sellUnitMl: 100,
      buyPrice: 11000,
      sellPrice: 24000,
      minW: 1000,
      minB: 500,
      wh: { q100: 5, q200: 4, q250: 4, manual: 200, bottle: 0 },
      branchStockOverrides: {
        [branchBanjarnegara.id]: { q100: 3, q200: 1, q250: 0, manual: 0, bottle: 0 }, // 500 ml (at threshold)
      },
    },
    {
      name: "AB. Bandito",
      type: "LITER",
      imageUrl: "/images/products/bandito.jpg",
      sellUnitMl: 100,
      buyPrice: 26000,
      sellPrice: 50000,
      minW: 800,
      minB: 500,
      wh: { q100: 2, q200: 1, q250: 1, manual: 50, bottle: 0 }, // 700 ml -> WAREHOUSE LOW STOCK
      branchStockOverrides: {
        [branchBanjarnegara.id]: { q100: 3, q200: 1, q250: 0, manual: 0, bottle: 0 }, // 500 ml
      },
    },
    {
      name: "A. Topaziana",
      type: "LITER",
      imageUrl: "/images/products/topaziana.jpg",
      sellUnitMl: 100,
      buyPrice: 25000,
      sellPrice: 50000,
      minW: 1000,
      minB: 500,
      wh: { q100: 6, q200: 5, q250: 4, manual: 0, bottle: 0 },
      branchStockOverrides: {
        [branchBanjarnegara.id]: { q100: 5, q200: 2, q250: 1, manual: 150, bottle: 0 }, // 1300 ml
      },
    },
    {
      name: "A. Cadence",
      type: "LITER",
      imageUrl: "/images/products/cadence.jpg",
      sellUnitMl: 100,
      buyPrice: 14000,
      sellPrice: 30000,
      minW: 1000,
      minB: 500,
      wh: { q100: 5, q200: 3, q250: 4, manual: 100, bottle: 0 },
      branchStockOverrides: {
        [branchBanjarnegara.id]: { q100: 0, q200: 0, q250: 0, manual: 0, bottle: 0 }, // 0 ml -> HABIS
      },
    },
    {
      name: "AB. Desperado",
      type: "LITER",
      imageUrl: "/images/products/desperado.jpg",
      sellUnitMl: 100,
      buyPrice: 7500,
      sellPrice: 15000,
      minW: 1000,
      minB: 500,
      wh: { q100: 8, q200: 4, q250: 4, manual: 400, bottle: 0 },
    },
    {
      name: "AB. Mysterieux",
      type: "LITER",
      imageUrl: "/images/products/mysterieux.jpg",
      sellUnitMl: 100,
      buyPrice: 20000,
      sellPrice: 40000,
      minW: 1000,
      minB: 500,
      wh: { q100: 4, q200: 3, q250: 2, manual: 200, bottle: 0 },
    },
    {
      name: "A. Gazelle",
      type: "LITER",
      imageUrl: "/images/products/gazelle.jpg",
      sellUnitMl: 100,
      buyPrice: 9500,
      sellPrice: 20000,
      minW: 1000,
      minB: 500,
      wh: { q100: 7, q200: 4, q250: 4, manual: 0, bottle: 0 },
    },
    {
      name: "Botol BT 01 50ML",
      type: "BOTOL",
      imageUrl: "/images/products/black-flower.jpg",
      bottleUnitLabel: "Botol 50ML",
      sellUnitMl: 1,
      buyPrice: 5500,
      sellPrice: 12000,
      minW: 20,
      minB: 10,
      wh: { q100: 0, q200: 0, q250: 0, manual: 0, bottle: 150 },
      branchStockOverrides: {
        [branchPurwokerto.id]: { q100: 0, q200: 0, q250: 0, manual: 0, bottle: 6 }, // LOW STOCK
      },
    },
    {
      name: "Absolut Pelarut 100ML",
      type: "BOTOL",
      imageUrl: "/images/products/one-directions.jpg",
      bottleUnitLabel: "Botol 100ML",
      sellUnitMl: 1,
      buyPrice: 8000,
      sellPrice: 18000,
      minW: 15,
      minB: 10,
      wh: { q100: 0, q200: 0, q250: 0, manual: 0, bottle: 95 },
    },
    {
      name: "Botol Spray 30ML Gold",
      type: "BOTOL",
      imageUrl: "/images/products/topaziana.jpg",
      bottleUnitLabel: "Botol 30ML",
      sellUnitMl: 1,
      buyPrice: 4500,
      sellPrice: 10000,
      minW: 20,
      minB: 10,
      wh: { q100: 0, q200: 0, q250: 0, manual: 0, bottle: 12 }, // WAREHOUSE LOW STOCK
    },
  ];

  const createdProducts = [];
  for (const p of seedProducts) {
    const whTotal =
      p.type === "LITER"
        ? computeLiterTotalMl({
            qty100ml: p.wh.q100,
            qty200ml: p.wh.q200,
            qty250ml: p.wh.q250,
            manualMl: p.wh.manual,
          })
        : p.wh.bottle;

    const product = await prisma.product.create({
      data: {
        name: p.name,
        type: p.type,
        imageUrl: p.imageUrl,
        bottleUnitLabel: p.bottleUnitLabel ?? null,
        sellUnitMl: p.sellUnitMl,
        buyPrice: p.buyPrice,
        sellPrice: p.sellPrice,
        minStockWarehouse: p.minW,
        minStockBranch: p.minB,
        warehouseStock: {
          create: {
            qty100ml: p.wh.q100,
            qty200ml: p.wh.q200,
            qty250ml: p.wh.q250,
            manualMl: p.wh.manual,
            totalStock: whTotal,
          },
        },
      },
    });
    createdProducts.push(product);

    if (whTotal <= p.minW) {
      await prisma.stockNotification.create({
        data: {
          productId: product.id,
          locationType: "WAREHOUSE",
          branchId: null,
          minStockThreshold: p.minW,
          currentStockSnapshot: whTotal,
          status: "PERLU_RESTOK",
          isRead: false,
        },
      });
    }

    for (const branch of allBranches) {
      const ov = p.branchStockOverrides?.[branch.id];
      const brBreakdown = ov ?? {
        q100: p.type === "LITER" ? 4 : 0,
        q200: p.type === "LITER" ? 2 : 0,
        q250: p.type === "LITER" ? 1 : 0,
        manual: p.type === "LITER" ? 150 : 0,
        bottle: p.type === "BOTOL" ? 35 : 0,
      };
      const brTotal =
        p.type === "LITER"
          ? computeLiterTotalMl({
              qty100ml: brBreakdown.q100,
              qty200ml: brBreakdown.q200,
              qty250ml: brBreakdown.q250,
              manualMl: brBreakdown.manual,
            })
          : brBreakdown.bottle;

      await prisma.branchStock.create({
        data: {
          branchId: branch.id,
          productId: product.id,
          qty100ml: brBreakdown.q100,
          qty200ml: brBreakdown.q200,
          qty250ml: brBreakdown.q250,
          manualMl: brBreakdown.manual,
          totalStock: brTotal,
          minStock: p.minB,
        },
      });

      if (brTotal <= p.minB) {
        await prisma.stockNotification.create({
          data: {
            productId: product.id,
            locationType: "BRANCH",
            branchId: branch.id,
            minStockThreshold: p.minB,
            currentStockSnapshot: brTotal,
            status: "PERLU_RESTOK",
            isRead: false,
          },
        });
      }
    }
  }

  // Create one resolved notification so Tab Selesai has realistic history
  await prisma.stockNotification.create({
    data: {
      productId: createdProducts[0].id,
      locationType: "WAREHOUSE",
      branchId: null,
      minStockThreshold: 1000,
      currentStockSnapshot: 3000,
      status: "SELESAI",
      isRead: true,
      triggeredAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
      resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 36),
    },
  });

  // Seed 8 sales transactions so pagination (> 5) and dashboard analytics work immediately
  const now = new Date();
  const sampleSales = [
    {
      offsetHours: 1,
      branch: branchBanjarnegara,
      cashier: admin,
      display: `ADMIN ${admin.name}`,
      items: [
        { p: createdProducts[0], qty: 2 },
        { p: createdProducts[1], qty: 1 },
        { p: createdProducts[9], qty: 2 },
      ],
    },
    {
      offsetHours: 2,
      branch: branchBanjarnegara,
      cashier: kasirFrisda,
      display: kasirFrisda.name,
      items: [
        { p: createdProducts[3], qty: 1 },
        { p: createdProducts[9], qty: 1 },
      ],
    },
    {
      offsetHours: 4,
      branch: branchPurwokerto,
      cashier: kasirJuan,
      display: kasirJuan.name,
      items: [
        { p: createdProducts[4], qty: 2 },
        { p: createdProducts[10], qty: 1 },
      ],
    },
    {
      offsetHours: 6,
      branch: branchSurabaya,
      cashier: kasirRaka,
      display: kasirRaka.name,
      items: [
        { p: createdProducts[0], qty: 3 },
        { p: createdProducts[7], qty: 1 },
      ],
    },
    {
      offsetHours: 26,
      branch: branchMandiraja,
      cashier: kasirSalsa,
      display: kasirSalsa.name,
      items: [
        { p: createdProducts[1], qty: 2 },
        { p: createdProducts[6], qty: 3 },
      ],
    },
    {
      offsetHours: 30,
      branch: branchBanjarnegara,
      cashier: kasirFrisda,
      display: kasirFrisda.name,
      items: [
        { p: createdProducts[2], qty: 2 },
        { p: createdProducts[8], qty: 1 },
      ],
    },
    {
      offsetHours: 50,
      branch: branchPurwokerto,
      cashier: kasirNadia,
      display: kasirNadia.name,
      items: [
        { p: createdProducts[0], qty: 2 },
        { p: createdProducts[4], qty: 1 },
        { p: createdProducts[11], qty: 2 },
      ],
    },
    {
      offsetHours: 74,
      branch: branchSurabaya,
      cashier: kasirRaka,
      display: kasirRaka.name,
      items: [
        { p: createdProducts[1], qty: 1 },
        { p: createdProducts[3], qty: 2 },
      ],
    },
  ];

  const seqByDay = new Map<string, number>();
  for (let idx = 0; idx < sampleSales.length; idx++) {
    const s = sampleSales[idx];
    const txDate = new Date(now.getTime() - s.offsetHours * 3600 * 1000);
    const key = getDateKeyDDMMYY(txDate);
    const dailySeq = (seqByDay.get(key) ?? 0) + 1;
    seqByDay.set(key, dailySeq);
    const totalItems = s.items.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = s.items.reduce((sum, i) => sum + i.p.sellPrice * i.qty, 0);
    const orderCode = formatOrderCode(txDate, dailySeq, totalItems);

    await prisma.transaction.create({
      data: {
        orderCode,
        branchId: s.branch.id,
        cashierId: s.cashier.id,
        cashierDisplayName: s.display,
        totalItems,
        subtotal,
        discountAmount: 0,
        taxAmount: 0,
        totalAmount: subtotal,
        createdAt: txDate,
        items: {
          create: s.items.map((i) => ({
            productId: i.p.id,
            productNameSnapshot: i.p.name,
            productTypeSnapshot: i.p.type,
            unitSizeSnapshot: i.p.sellUnitMl,
            quantity: i.qty,
            unitPrice: i.p.sellPrice,
            lineTotal: i.p.sellPrice * i.qty,
          })),
        },
      },
    });
  }

  for (const [dateKey, lastSeq] of seqByDay.entries()) {
    await prisma.dailyOrderSequence.upsert({
      where: { dateKey },
      update: { lastSeq },
      create: { dateKey, lastSeq },
    });
  }

  // Seed 7 restock logs so Riwayat Restok pagination (> 5) is visible right away
  const sampleRestocks = [
    {
      code: "RS-261224-01",
      target: "WAREHOUSE" as const,
      branch: null,
      note: "Restok rutin mingguan dari supplier pusat",
      offsetHours: 3,
      items: [
        { p: createdProducts[0], d100: 5, d200: 2, d250: 2, dMan: 100, dTot: 1500 },
        { p: createdProducts[1], d100: 2, d200: 2, d250: 0, dMan: 0, dTot: 600 },
      ],
    },
    {
      code: "RS-261224-02",
      target: "BRANCH" as const,
      branch: branchBanjarnegara,
      note: "Pengiriman stok akhir pekan Cabang Banjarnegara",
      offsetHours: 8,
      items: [
        { p: createdProducts[0], d100: 4, d200: 2, d250: 0, dMan: 0, dTot: 800 },
        { p: createdProducts[4], d100: 2, d200: 1, d250: 0, dMan: 0, dTot: 400 },
      ],
    },
    {
      code: "RS-261223-01",
      target: "BRANCH" as const,
      branch: branchPurwokerto,
      note: "Restok kemasan botol untuk Purwokerto",
      offsetHours: 25,
      items: [{ p: createdProducts[9], d100: 0, d200: 0, d250: 0, dMan: 0, dTot: 30 }],
    },
    {
      code: "RS-261222-01",
      target: "WAREHOUSE" as const,
      branch: null,
      note: "Penambahan varian wangi populer",
      offsetHours: 49,
      items: [{ p: createdProducts[7], d100: 4, d200: 2, d250: 2, dMan: 200, dTot: 1500 }],
    },
    {
      code: "RS-261221-01",
      target: "BRANCH" as const,
      branch: branchSurabaya,
      note: "Kirim batch Desember Surabaya Wangi",
      offsetHours: 72,
      items: [{ p: createdProducts[6], d100: 5, d200: 0, d250: 2, dMan: 0, dTot: 1000 }],
    },
    {
      code: "RS-261220-01",
      target: "BRANCH" as const,
      branch: branchMandiraja,
      note: "Restok cepat cabang Mandiraja",
      offsetHours: 96,
      items: [{ p: createdProducts[8], d100: 3, d200: 2, d250: 0, dMan: 0, dTot: 700 }],
    },
    {
      code: "RS-261219-01",
      target: "WAREHOUSE" as const,
      branch: null,
      note: "Stok pelarut absolut gudang pusat",
      offsetHours: 120,
      items: [{ p: createdProducts[10], d100: 0, d200: 0, d250: 0, dMan: 0, dTot: 50 }],
    },
  ];

  for (const r of sampleRestocks) {
    const dt = new Date(now.getTime() - r.offsetHours * 3600 * 1000);
    await prisma.restockLog.create({
      data: {
        restockCode: r.code,
        targetType: r.target,
        branchId: r.branch?.id ?? null,
        adminId: admin.id,
        totalStockAdded: r.items.reduce((sum, i) => sum + i.dTot, 0),
        note: r.note,
        createdAt: dt,
        items: {
          create: r.items.map((i) => ({
            productId: i.p.id,
            productNameSnapshot: i.p.name,
            productTypeSnapshot: i.p.type,
            delta100ml: i.d100,
            delta200ml: i.d200,
            delta250ml: i.d250,
            deltaManualMl: i.dMan,
            deltaTotal: i.dTot,
          })),
        },
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
