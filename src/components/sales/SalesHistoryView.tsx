"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Printer, Search, X } from "lucide-react";
import { formatDateTimeTable, formatRupiah } from "@/lib/domain";
import { EmptyState } from "@/components/ui/EmptyState";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { ReceiptPrintModal, type ReceiptTransactionData } from "@/components/pos/ReceiptPrintModal";
import { TableSkeleton } from "@/components/ui/SkeletonRows";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { Tooltip } from "@/components/ui/Tooltip";

interface SalesRow extends ReceiptTransactionData {
  id: string;
}

interface SalesHistoryViewProps {
  isAdmin: boolean;
  branches: Array<{ id: string; name: string }>;
}

export function SalesHistoryView({ isAdmin, branches }: SalesHistoryViewProps) {
  const [q, setQ] = useState("");
  const [period, setPeriod] = useState("all");
  const [branchFilter, setBranchFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "totalAmount">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const [rows, setRows] = useState<SalesRow[]>([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalInDatabase: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [detailRow, setDetailRow] = useState<SalesRow | null>(null);
  const [printTx, setPrintTx] = useState<ReceiptTransactionData | null>(null);

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q,
        period,
        sortBy,
        sortDir,
        page: String(page),
        limit: String(limit),
      });
      if (isAdmin && branchFilter) params.set("branchId", branchFilter);
      if (period === "custom" && fromDate) params.set("from", fromDate);
      if (period === "custom" && toDate) params.set("to", toDate);

      const res = await fetch(`/api/sales?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setRows(data.data ?? []);
        setMeta(data.meta);
      }
    } finally {
      setLoading(false);
    }
  }, [q, period, branchFilter, fromDate, toDate, sortBy, sortDir, page, limit, isAdmin]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadSales();
    }, 150);
    return () => clearTimeout(t);
  }, [loadSales]);

  function handleSort(field: string) {
    const typed = field === "totalAmount" ? "totalAmount" : "createdAt";
    if (sortBy === typed) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(typed);
      setSortDir("desc");
    }
    setPage(1);
  }

  function resetFilters() {
    setQ("");
    setPeriod("all");
    setBranchFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCDFE5] bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#76818F]" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama kasir, ID pesanan, atau barang..."
            className="h-11 w-full rounded-lg border border-[#DCDFE5] pr-3.5 pl-10 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
          />
        </div>

        <select
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            setPage(1);
          }}
          aria-label="Filter waktu"
          className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
        >
          <option value="all">Waktu: Semua</option>
          <option value="today">Hari Ini</option>
          <option value="week">Minggu Ini</option>
          <option value="month">Bulan Ini</option>
          <option value="custom">Custom Tanggal</option>
        </select>

        {period === "custom" ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-lg border border-[#DCDFE5] px-3 text-sm text-[#192434]"
            />
            <span className="text-xs text-[#5B6676]">s/d</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-lg border border-[#DCDFE5] px-3 text-sm text-[#192434]"
            />
          </div>
        ) : null}

        {isAdmin ? (
          <select
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter lokasi cabang"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
          >
            <option value="">Lokasi: Semua Cabang</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {/* Table or Empty */}
      {loading ? (
        <TableSkeleton rows={5} cols={isAdmin ? 7 : 6} />
      ) : rows.length === 0 ? (
        <EmptyState
          mode={meta.totalInDatabase === 0 ? "database-empty" : "search-empty"}
          onResetFilter={resetFilters}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="bg-[#BACFFC] text-[#192434]">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">No</th>
                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Tanggal & Jam"
                      field="createdAt"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Nama Barang</th>
                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Total Harga"
                      field="totalAmount"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Nama Kasir</th>
                  {isAdmin ? (
                    <th className="px-4 py-3.5 font-semibold">Lokasi</th>
                  ) : null}
                  <th className="px-4 py-3.5 text-center font-semibold">Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCDFE5] text-[#414D5D]">
                {rows.map((row, index) => {
                  const fullSummary = row.items
                    .map((i) => `${i.productNameSnapshot} (${i.quantity}x)`)
                    .join(", ");
                  const rowNum = (meta.page - 1) * meta.limit + index + 1;

                  return (
                    <tr key={row.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#5B6676]">
                        {rowNum}.
                      </td>
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#192434]">
                        {formatDateTimeTable(row.createdAt)}
                      </td>
                      <td className="max-w-[260px] px-4 py-3.5">
                        <Tooltip content={fullSummary}>
                          <span className="block max-w-[240px] truncate font-medium text-[#192434]">
                            {fullSummary}
                          </span>
                        </Tooltip>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold tabular-nums text-[#192434]">
                        {formatRupiah(row.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#192434]">
                        {row.cashierDisplayName}
                      </td>
                      {isAdmin ? (
                        <td className="px-4 py-3.5 text-[#414D5D]">{row.branch.name}</td>
                      ) : null}
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setDetailRow(row)}
                          className="min-h-[36px] rounded-lg border border-[#18469E] px-3.5 text-xs font-semibold text-[#18469E] transition hover:bg-[#E6EFFE]"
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

      {/* Detail Penjualan Modal */}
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
                  Detail Penjualan
                </h2>
                <p className="font-mono text-xs font-semibold text-[#18469E]">
                  {detailRow.orderCode}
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
                <span className="text-[#5B6676]">Waktu Transaksi</span>
                <p className="mt-0.5 font-mono font-semibold text-[#192434]">
                  {formatDateTimeTable(detailRow.createdAt)}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Cabang</span>
                <p className="mt-0.5 font-semibold text-[#192434]">
                  {detailRow.branch.name}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Kasir</span>
                <p className="mt-0.5 font-semibold text-[#192434]">
                  {detailRow.cashierDisplayName}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Total Item</span>
                <p className="mt-0.5 font-mono font-semibold text-[#192434]">
                  {detailRow.totalItems} unit
                </p>
              </div>
            </div>

            <div className="mt-4 max-h-60 divide-y divide-[#DCDFE5] overflow-y-auto rounded-xl border border-[#DCDFE5]">
              {detailRow.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#192434]">
                      {item.productNameSnapshot}
                    </p>
                    <p className="text-xs text-[#5B6676]">
                      {item.quantity} x {formatRupiah(item.unitPrice)} (
                      {item.productTypeSnapshot === "LITER"
                        ? `${item.unitSizeSnapshot} ml`
                        : "botol"}
                      )
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#192434]">
                    {formatRupiah(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#DCDFE5] pt-4">
              <div>
                <span className="text-xs text-[#5B6676]">Total Bayar</span>
                <p className="font-mono text-lg font-bold tabular-nums text-[#192434]">
                  {formatRupiah(detailRow.totalAmount)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDetailRow(null)}
                  className="min-h-[44px] rounded-lg border border-[#DCDFE5] px-4 text-sm font-medium text-[#414D5D] hover:bg-[#F9FAFB]"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailRow;
                    setDetailRow(null);
                    setPrintTx(target);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-4 text-sm font-medium text-white hover:bg-[#12367C]"
                >
                  <Printer className="h-4 w-4" />
                  Cetak Ulang Nota
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ReceiptPrintModal
        open={Boolean(printTx)}
        transaction={printTx}
        onClose={() => setPrintTx(null)}
      />
    </div>
  );
}
