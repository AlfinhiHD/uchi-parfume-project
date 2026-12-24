"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { formatDateTimeTable, formatNumber } from "@/lib/domain";
import { EmptyState } from "@/components/ui/EmptyState";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { TableSkeleton } from "@/components/ui/SkeletonRows";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { Tooltip } from "@/components/ui/Tooltip";

interface RestockHistoryRow {
  id: string;
  restockCode: string;
  targetType: "WAREHOUSE" | "BRANCH";
  totalStockAdded: number;
  note: string | null;
  createdAt: string;
  branch: { id: string; name: string } | null;
  admin: { id: string; name: string };
  items: Array<{
    id: string;
    productNameSnapshot: string;
    productTypeSnapshot: "LITER" | "BOTOL";
    delta100ml: number;
    delta200ml: number;
    delta250ml: number;
    deltaManualMl: number;
    deltaTotal: number;
  }>;
}

export default function AdminRestockHistoryPage() {
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("ALL");
  const [period, setPeriod] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "totalStockAdded">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const [rows, setRows] = useState<RestockHistoryRow[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalInDatabase: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [detailRow, setDetailRow] = useState<RestockHistoryRow | null>(null);

  useEffect(() => {
    fetch("/api/admin/branches", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setBranches(d.data ?? []))
      .catch(() => {});
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q,
        location,
        period,
        sortBy,
        sortDir,
        page: String(page),
        limit: String(limit),
      });
      if (period === "custom" && fromDate) params.set("from", fromDate);
      if (period === "custom" && toDate) params.set("to", toDate);

      const res = await fetch(`/api/admin/restock/history?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setRows(data.data ?? []);
        setMeta(data.meta);
      }
    } finally {
      setLoading(false);
    }
  }, [q, location, period, fromDate, toDate, sortBy, sortDir, page, limit]);

  useEffect(() => {
    const t = setTimeout(() => loadHistory(), 150);
    return () => clearTimeout(t);
  }, [loadHistory]);

  function handleSort(field: string) {
    const next = field === "totalStockAdded" ? "totalStockAdded" : "createdAt";
    if (sortBy === next) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(next);
      setSortDir("desc");
    }
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCDFE5] bg-white p-4">
        <div className="relative min-w-[210px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#76818F]" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama admin, kode, atau produk..."
            className="h-11 w-full rounded-lg border border-[#DCDFE5] pr-3.5 pl-10 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
          />
        </div>

        <select
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          aria-label="Filter lokasi restok"
          className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D]"
        >
          <option value="ALL">Lokasi: Semua</option>
          <option value="WAREHOUSE">Gudang Pusat</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            setPage(1);
          }}
          aria-label="Filter waktu restok"
          className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D]"
        >
          <option value="all">Waktu: Semua</option>
          <option value="today">Hari Ini</option>
          <option value="week">Minggu Ini</option>
          <option value="month">Bulan Ini</option>
          <option value="custom">Custom Tanggal</option>
        </select>

        {period === "custom" ? (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-lg border border-[#DCDFE5] px-3 text-sm"
            />
            <span className="text-xs text-[#5B6676]">s/d</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-lg border border-[#DCDFE5] px-3 text-sm"
            />
          </div>
        ) : null}
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={7} />
      ) : rows.length === 0 ? (
        <EmptyState
          mode={meta.totalInDatabase === 0 ? "database-empty" : "search-empty"}
          onResetFilter={() => {
            setQ("");
            setLocation("ALL");
            setPeriod("all");
            setFromDate("");
            setToDate("");
            setPage(1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="bg-[#BACFFC] text-[#192434]">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">No</th>
                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Tanggal & Jam Restok"
                      field="createdAt"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Nama Barang</th>
                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Total Stok Restok"
                      field="totalStockAdded"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Lokasi Restok</th>
                  <th className="px-4 py-3.5 font-semibold">Nama Admin</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCDFE5] text-[#414D5D]">
                {rows.map((row, idx) => {
                  const rowNum = (meta.page - 1) * meta.limit + idx + 1;
                  const summary = row.items
                    .map(
                      (i) =>
                        `${i.productNameSnapshot} (+${formatNumber(i.deltaTotal)} ${
                          i.productTypeSnapshot === "LITER" ? "ml" : "pcs"
                        })`
                    )
                    .join(", ");

                  return (
                    <tr key={row.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#5B6676]">
                        {rowNum}.
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#192434]">
                        {formatDateTimeTable(row.createdAt)}
                      </td>
                      <td className="max-w-[260px] px-4 py-3.5">
                        <Tooltip content={summary}>
                          <span className="block max-w-[240px] truncate font-medium text-[#192434]">
                            {summary}
                          </span>
                        </Tooltip>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold tabular-nums text-[#18469E]">
                        {formatNumber(row.totalStockAdded)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#192434]">
                        {row.targetType === "WAREHOUSE"
                          ? "Gudang Pusat"
                          : row.branch?.name ?? "Cabang"}
                      </td>
                      <td className="px-4 py-3.5">{row.admin.name}</td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setDetailRow(row)}
                          className="min-h-[36px] rounded-lg border border-[#18469E] px-3.5 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={meta.page}
            limit={meta.limit}
            total={meta.total}
            totalPages={meta.totalPages}
            onPageChange={setPage}
            onLimitChange={(next) => {
              setLimit(next);
              setPage(1);
            }}
          />
        </div>
      )}

      {/* Modal Detail Restok */}
      {detailRow ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DCDFE5] pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#192434]">
                  Detail Restok
                </h2>
                <p className="font-mono text-xs font-semibold text-[#18469E]">
                  {detailRow.restockCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRow(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F9FAFB] p-3.5 text-xs">
              <div>
                <span className="text-[#5B6676]">Waktu Restok</span>
                <p className="mt-0.5 font-mono font-semibold text-[#192434]">
                  {formatDateTimeTable(detailRow.createdAt)}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Lokasi Tujuan</span>
                <p className="mt-0.5 font-semibold text-[#192434]">
                  {detailRow.targetType === "WAREHOUSE"
                    ? "Gudang Pusat"
                    : detailRow.branch?.name ?? "Cabang"}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Admin</span>
                <p className="mt-0.5 font-semibold text-[#192434]">{detailRow.admin.name}</p>
              </div>
              <div>
                <span className="text-[#5B6676]">Total Penambahan</span>
                <p className="mt-0.5 font-mono font-bold text-[#18469E]">
                  +{formatNumber(detailRow.totalStockAdded)}
                </p>
              </div>
            </div>

            <div className="mt-4 max-h-60 divide-y divide-[#DCDFE5] overflow-y-auto rounded-xl border border-[#DCDFE5]">
              {detailRow.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#192434]">
                      {idx + 1}. {item.productNameSnapshot}
                    </p>
                    {item.productTypeSnapshot === "LITER" ? (
                      <p className="mt-0.5 font-mono text-xs text-[#5B6676]">
                        100ml: {item.delta100ml} · 200ml: {item.delta200ml} · 250ml:{" "}
                        {item.delta250ml} · Manual: {item.deltaManualMl} ml
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-[#5B6676]">Jenis: Produk Botol</p>
                    )}
                  </div>
                  <span className="shrink-0 font-mono font-bold tabular-nums text-[#18469E]">
                    +{formatNumber(item.deltaTotal)}{" "}
                    {item.productTypeSnapshot === "LITER" ? "ml" : "pcs"}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-[#DCDFE5] bg-[#F9FAFB] p-3.5 text-xs">
              <span className="font-semibold text-[#192434]">Catatan:</span>
              <p className="mt-1 text-[#414D5D]">
                {detailRow.note || "Tidak ada catatan tambahan."}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
