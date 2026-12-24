"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Receipt, TrendingUp, Warehouse } from "lucide-react";
import { formatNumber, formatRupiah, formatUnitStock } from "@/lib/domain";

interface DashboardData {
  kpi: {
    revenue: number;
    totalTransactions: number;
    totalItemsSold: number;
    activeAlertCount: number;
    totalWarehouseMl: number;
    totalWarehouseBottles: number;
    branchBreakdown: Array<{
      branchId: string;
      branchName: string;
      transactions: number;
      revenue: number;
    }>;
  };
  topProducts: Array<{
    rank: number;
    productId: string;
    name: string;
    type: "LITER" | "BOTOL";
    soldQty: number;
    revenue: number;
    remainingStock: number;
  }>;
  lowStockAlerts: Array<{
    id: string;
    locationType: "WAREHOUSE" | "BRANCH";
    branchId: string | null;
    currentStockSnapshot: number;
    minStockThreshold: number;
    product: { id: string; name: string; type: "LITER" | "BOTOL" };
    branch: { id: string; name: string } | null;
  }>;
  branches: Array<{ id: string; name: string }>;
}

export default function AdminDashboardPage() {
  const [branchId, setBranchId] = useState("");
  const [period, setPeriod] = useState("month");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period });
      if (branchId) params.set("branchId", branchId);
      const res = await fetch(`/api/admin/dashboard?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [branchId, period]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCDFE5] bg-white p-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#192434]">
            Ringkasan Operasional Real-time
          </h2>
          <p className="text-xs text-[#5B6676]">
            Pantau omzet penjualan, 5 produk terlaris, dan peringatan stok menipis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Rentang waktu dashboard"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#192434] focus:border-[#18469E] focus:outline-none"
          >
            <option value="today">Hari Ini</option>
            <option value="week">7 Hari Terakhir</option>
            <option value="month">Bulan Ini</option>
            <option value="all">Semua Waktu</option>
          </select>

          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            aria-label="Filter cabang dashboard"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#192434] focus:border-[#18469E] focus:outline-none"
          >
            <option value="">Semua Cabang</option>
            {data?.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-xl border border-[#DCDFE5] bg-white p-5"
            />
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[#DCDFE5] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5B6676]">
              <span>Omzet Penjualan</span>
              <TrendingUp className="h-4 w-4 text-[#18469E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#192434]">
              {formatRupiah(data.kpi.revenue)}
            </p>
            <p className="mt-1.5 text-xs text-[#15803D]">
              {formatNumber(data.kpi.totalItemsSold)} item terjual pada periode aktif
            </p>
          </div>

          <div className="rounded-xl border border-[#DCDFE5] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5B6676]">
              <span>Total Transaksi</span>
              <Receipt className="h-4 w-4 text-[#18469E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#192434]">
              {formatNumber(data.kpi.totalTransactions)} Nota
            </p>
            <p className="mt-1.5 truncate text-xs text-[#5B6676]">
              {data.kpi.branchBreakdown.length > 0
                ? data.kpi.branchBreakdown
                    .slice(0, 2)
                    .map((b) => `${b.branchName} (${b.transactions})`)
                    .join(" · ")
                : "Belum ada transaksi"}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCDFE5] bg-white p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5B6676]">
              <span>Stok Gudang Pusat</span>
              <Warehouse className="h-4 w-4 text-[#18469E]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#192434]">
              {formatNumber(data.kpi.totalWarehouseMl)} ml
            </p>
            <p className="mt-1.5 font-mono text-xs text-[#5B6676] tabular-nums">
              + {formatNumber(data.kpi.totalWarehouseBottles)} botol tersedia
            </p>
          </div>

          <Link
            href="/admin/notifications"
            className="group rounded-xl border border-[#DCDFE5] bg-white p-5 transition hover:border-[#EA1C24]/50"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[#5B6676]">
              <span>Notifikasi Stok Menipis</span>
              <AlertTriangle className="h-4 w-4 text-[#D91B23]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#D91B23]">
              {data.kpi.activeAlertCount} Item Perlu Restok
            </p>
            <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#18469E] group-hover:underline">
              <span>Kelola stok menipis</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </p>
          </Link>
        </div>
      ) : null}

      {/* Two-Column Analytics & Alerts */}
      {data ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr_1fr]">
          {/* Top 5 Produk Terlaris */}
          <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
            <div className="border-b border-[#DCDFE5] px-5 py-4">
              <h3 className="font-display text-base font-bold text-[#192434]">
                5 Produk Terlaris
              </h3>
            </div>

            {data.topProducts.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-[#5B6676]">
                Belum ada data penjualan untuk periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-[#BACFFC] text-[#192434]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">No</th>
                      <th className="px-4 py-3 font-semibold">Nama Produk</th>
                      <th className="px-4 py-3 font-semibold">Terjual</th>
                      <th className="px-4 py-3 font-semibold">Omzet</th>
                      <th className="px-4 py-3 font-semibold">Sisa Stok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCDFE5] text-[#414D5D]">
                    {data.topProducts.map((item) => (
                      <tr key={item.productId} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3 font-mono tabular-nums text-[#5B6676]">
                          {item.rank}.
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#192434]">
                          {item.name}
                          <span className="ml-2 rounded bg-[#E6EFFE] px-1.5 py-0.5 text-[11px] font-medium text-[#18469E]">
                            {item.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {formatNumber(item.soldQty)} unit
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold tabular-nums text-[#192434]">
                          {formatRupiah(item.revenue)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {formatUnitStock(item.remainingStock, item.type)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Low Stock Real-time Panel */}
          <div className="flex flex-col rounded-xl border border-[#DCDFE5] bg-white">
            <div className="flex items-center justify-between border-b border-[#DCDFE5] px-5 py-4">
              <h3 className="font-display text-base font-bold text-[#192434]">
                Stok Segera Habis (Real-time)
              </h3>
              <Link
                href="/admin/notifications"
                className="text-xs font-semibold text-[#18469E] hover:underline"
              >
                Lihat Semua
              </Link>
            </div>

            <div className="flex-1 divide-y divide-[#DCDFE5] px-5">
              {data.lowStockAlerts.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#5B6676]">
                  Seluruh produk di gudang dan cabang masih aman.
                </p>
              ) : (
                data.lowStockAlerts.map((alert) => {
                  const restockHref =
                    alert.locationType === "WAREHOUSE"
                      ? `/admin/restock/warehouse?productId=${alert.product.id}`
                      : `/admin/restock/branch?branchId=${alert.branchId ?? ""}&productId=${alert.product.id}`;

                  return (
                    <div
                      key={alert.id}
                      className="flex items-center justify-between gap-3 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#192434]">
                          {alert.product.name} ·{" "}
                          <span className="text-[#414D5D]">
                            {alert.locationType === "WAREHOUSE"
                              ? "Gudang Pusat"
                              : alert.branch?.name ?? "Cabang"}
                          </span>
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-[#5B6676] tabular-nums">
                          Sisa {formatUnitStock(alert.currentStockSnapshot, alert.product.type)}{" "}
                          (Min. {formatUnitStock(alert.minStockThreshold, alert.product.type)})
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-[#FEECEE] px-2.5 py-1 text-xs font-semibold text-[#D91B23]">
                          Perlu Restok
                        </span>
                        <Link
                          href={restockHref}
                          className="inline-flex min-h-[34px] items-center rounded-lg border border-[#18469E] px-3 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]"
                        >
                          Restok
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
