"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { formatDateTimeTable, formatUnitStock } from "@/lib/domain";
import { EmptyState } from "@/components/ui/EmptyState";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { TableSkeleton } from "@/components/ui/SkeletonRows";
import { SortableHeader } from "@/components/ui/SortableHeader";

interface NotificationRow {
  id: string;
  locationType: "WAREHOUSE" | "BRANCH";
  branchId: string | null;
  minStockThreshold: number;
  currentStockSnapshot: number;
  status: "PERLU_RESTOK" | "SELESAI";
  triggeredAt: string;
  resolvedAt: string | null;
  product: { id: string; name: string; type: "LITER" | "BOTOL" };
  branch: { id: string; name: string } | null;
}

export default function AdminNotificationsPage() {
  const [tab, setTab] = useState<"PERLU_RESTOK" | "SELESAI">("PERLU_RESTOK");
  const [q, setQ] = useState("");
  const [type, setType] = useState("ALL");
  const [location, setLocation] = useState("ALL");
  const [date, setDate] = useState("");
  const [sortBy, setSortBy] = useState<"triggeredAt" | "minStockThreshold">("triggeredAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string }>>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalInDatabase: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/branches", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setBranches(d.data ?? []))
      .catch(() => {});
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: tab,
        q,
        type,
        location,
        sortBy,
        sortDir,
        page: String(page),
        limit: String(limit),
      });
      if (date) params.set("date", date);

      const res = await fetch(`/api/admin/notifications?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setRows(data.data ?? []);
        setActiveCount(data.activeCount ?? 0);
        setMeta(data.meta);
      }
    } finally {
      setLoading(false);
    }
  }, [tab, q, type, location, date, sortBy, sortDir, page, limit]);

  useEffect(() => {
    const t = setTimeout(() => loadNotifications(), 150);
    return () => clearTimeout(t);
  }, [loadNotifications]);

  function handleSort(field: string) {
    const next =
      field === "minStockThreshold" ? "minStockThreshold" : "triggeredAt";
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
      {/* Toolbar */}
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
            placeholder="Cari nama produk..."
            className="h-11 w-full rounded-lg border border-[#DCDFE5] pr-3.5 pl-10 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
          />
        </div>

        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          aria-label="Filter jenis produk"
          className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D]"
        >
          <option value="ALL">Jenis: Semua</option>
          <option value="LITER">Produk Liter</option>
          <option value="BOTOL">Produk Botol</option>
        </select>

        <select
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          aria-label="Filter lokasi"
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

        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(1);
          }}
          aria-label="Filter tanggal notifikasi"
          className="h-11 rounded-lg border border-[#DCDFE5] px-3 text-sm text-[#192434]"
        />
      </div>

      {/* Tabs: Perlu Restok | Selesai */}
      <div className="flex border-b border-[#DCDFE5]">
        <button
          type="button"
          onClick={() => {
            setTab("PERLU_RESTOK");
            setPage(1);
          }}
          className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-6 text-sm font-semibold transition ${
            tab === "PERLU_RESTOK"
              ? "border-[#18469E] text-[#18469E]"
              : "border-transparent text-[#5B6676] hover:text-[#192434]"
          }`}
        >
          <span>Perlu Restok</span>
          <span className="rounded-full bg-[#FEECEE] px-2 py-0.5 font-mono text-xs font-bold text-[#D91B23]">
            {activeCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("SELESAI");
            setPage(1);
          }}
          className={`min-h-[44px] border-b-2 px-6 text-sm font-semibold transition ${
            tab === "SELESAI"
              ? "border-[#18469E] text-[#18469E]"
              : "border-transparent text-[#5B6676] hover:text-[#192434]"
          }`}
        >
          Selesai
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={8} />
      ) : rows.length === 0 ? (
        <EmptyState
          mode={meta.totalInDatabase === 0 ? "database-empty" : "search-empty"}
          onResetFilter={() => {
            setQ("");
            setType("ALL");
            setLocation("ALL");
            setDate("");
            setPage(1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead className="bg-[#BACFFC] text-[#192434]">
                <tr>
                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Tanggal"
                      field="triggeredAt"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Nama Produk</th>
                  <th className="px-4 py-3.5 font-semibold">Jenis</th>
                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Minimum Stok"
                      field="minStockThreshold"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Stok Sekarang</th>
                  <th className="px-4 py-3.5 font-semibold">Lokasi</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCDFE5] text-[#414D5D]">
                {rows.map((row) => {
                  const restockHref =
                    row.locationType === "WAREHOUSE"
                      ? `/admin/restock/warehouse?productId=${row.product.id}`
                      : `/admin/restock/branch?branchId=${row.branchId ?? ""}&productId=${row.product.id}`;

                  return (
                    <tr key={row.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#192434]">
                        {formatDateTimeTable(
                          tab === "SELESAI" && row.resolvedAt
                            ? row.resolvedAt
                            : row.triggeredAt
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#192434]">
                        {row.product.name}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded bg-[#E6EFFE] px-2 py-0.5 text-xs font-medium text-[#18469E]">
                          {row.product.type}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums">
                        {formatUnitStock(row.minStockThreshold, row.product.type)}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold tabular-nums text-[#192434]">
                        {formatUnitStock(row.currentStockSnapshot, row.product.type)}
                      </td>
                      <td className="px-4 py-3.5">
                        {row.locationType === "WAREHOUSE"
                          ? "Gudang Pusat"
                          : row.branch?.name ?? "Cabang"}
                      </td>
                      <td className="px-4 py-3.5">
                        {row.status === "PERLU_RESTOK" ? (
                          <span className="rounded-full bg-[#FEECEE] px-2.5 py-1 text-xs font-semibold text-[#D91B23]">
                            Perlu Restok
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#EAFEF4] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                            Selesai
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {row.status === "PERLU_RESTOK" ? (
                          <Link
                            href={restockHref}
                            className="inline-flex min-h-[36px] items-center rounded-lg bg-[#18469E] px-3.5 text-xs font-semibold text-white hover:bg-[#12367C]"
                          >
                            Restok
                          </Link>
                        ) : (
                          <span className="text-xs text-[#76818F]">Terselesaikan</span>
                        )}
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
    </div>
  );
}
