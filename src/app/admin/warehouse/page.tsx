"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  computeLiterTotalMl,
  formatNumber,
  formatRupiah,
} from "@/lib/domain";
import { showConfirmAlert, showErrorAlert, showSuccessAlert } from "@/lib/client/swal";
import { EmptyState } from "@/components/ui/EmptyState";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { TableSkeleton } from "@/components/ui/SkeletonRows";
import { SortableHeader } from "@/components/ui/SortableHeader";
import { Tooltip } from "@/components/ui/Tooltip";

interface WarehouseProductRow {
  id: string;
  name: string;
  type: "LITER" | "BOTOL";
  imageUrl: string | null;
  bottleUnitLabel: string | null;
  sellUnitMl: number;
  buyPrice: number;
  sellPrice: number;
  minStockWarehouse: number;
  minStockBranch: number;
  qty100ml: number;
  qty200ml: number;
  qty250ml: number;
  manualMl: number;
  totalStock: number;
  stockStatus: "AMAN" | "MENIPIS" | "HABIS";
  updatedAt: string;
}

export default function AdminWarehousePage() {
  const [activeTab, setActiveTab] = useState<"LITER" | "BOTOL">("LITER");
  const [q, setQ] = useState("");
  const [stockStatus, setStockStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [showBuyPrice, setShowBuyPrice] = useState(false);

  const [restockMenuOpen, setRestockMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const [rows, setRows] = useState<WarehouseProductRow[]>([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalInDatabase: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  // Modal Form State (Separated Liter vs Botol per DEC-02)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formType, setFormType] = useState<"LITER" | "BOTOL">("LITER");
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [bottleUnitLabel, setBottleUnitLabel] = useState("Botol 50ML");
  const [sellUnitMl, setSellUnitMl] = useState(100);
  const [buyPrice, setBuyPrice] = useState(0);
  const [sellPrice, setSellPrice] = useState(25000);
  const [minStockWarehouse, setMinStockWarehouse] = useState(1000);
  const [minStockBranch, setMinStockBranch] = useState(500);
  const [qty100ml, setQty100ml] = useState(0);
  const [qty200ml, setQty200ml] = useState(0);
  const [qty250ml, setQty250ml] = useState(0);
  const [manualMl, setManualMl] = useState(0);
  const [totalBottleStock, setTotalBottleStock] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: activeTab,
        q,
        stockStatus,
        sortBy,
        sortDir,
        page: String(page),
        limit: String(limit),
      });
      const res = await fetch(`/api/admin/warehouse/products?${params.toString()}`, {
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
  }, [activeTab, q, stockStatus, sortBy, sortDir, page, limit]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadProducts();
    }, 150);
    return () => clearTimeout(t);
  }, [loadProducts]);

  function openCreateModal(type: "LITER" | "BOTOL") {
    setAddMenuOpen(false);
    setEditingId(null);
    setFormType(type);
    setName("");
    setImageUrl(null);
    setBottleUnitLabel(type === "BOTOL" ? "Botol 50ML" : "");
    setSellUnitMl(type === "LITER" ? 100 : 1);
    setBuyPrice(0);
    setSellPrice(type === "LITER" ? 25000 : 12000);
    setMinStockWarehouse(type === "LITER" ? 1000 : 20);
    setMinStockBranch(type === "LITER" ? 500 : 10);
    setQty100ml(0);
    setQty200ml(0);
    setQty250ml(0);
    setManualMl(0);
    setTotalBottleStock(0);
    setModalOpen(true);
  }

  function openEditModal(row: WarehouseProductRow) {
    setEditingId(row.id);
    setFormType(row.type);
    setName(row.name);
    setImageUrl(row.imageUrl);
    setBottleUnitLabel(row.bottleUnitLabel ?? "Botol");
    setSellUnitMl(row.sellUnitMl);
    setBuyPrice(row.buyPrice);
    setSellPrice(row.sellPrice);
    setMinStockWarehouse(row.minStockWarehouse);
    setMinStockBranch(row.minStockBranch);
    setQty100ml(row.qty100ml);
    setQty200ml(row.qty200ml);
    setQty250ml(row.qty250ml);
    setManualMl(row.manualMl);
    setTotalBottleStock(row.totalStock);
    setModalOpen(true);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload gagal");
      setImageUrl(data.url);
    } catch (err) {
      await showErrorAlert(
        "Upload Gagal!",
        err instanceof Error ? err.message : "Gagal mengunggah foto produk"
      );
    } finally {
      setUploading(false);
    }
  }

  const computedLiterTotal = computeLiterTotalMl({
    qty100ml,
    qty200ml,
    qty250ml,
    manualMl,
  });

  const isFormValid =
    name.trim().length >= 2 &&
    sellPrice >= 100 &&
    buyPrice >= 0 &&
    minStockWarehouse >= 0 &&
    minStockBranch >= 0 &&
    (formType === "LITER" ? sellUnitMl >= 1 : totalBottleStock >= 0);

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!isFormValid || saving) return;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        type: formType,
        imageUrl,
        bottleUnitLabel: formType === "BOTOL" ? bottleUnitLabel.trim() || "Botol" : null,
        sellUnitMl: formType === "LITER" ? sellUnitMl : 1,
        buyPrice,
        sellPrice,
        minStockWarehouse,
        minStockBranch,
        qty100ml: formType === "LITER" ? qty100ml : 0,
        qty200ml: formType === "LITER" ? qty200ml : 0,
        qty250ml: formType === "LITER" ? qty250ml : 0,
        manualMl: formType === "LITER" ? manualMl : 0,
        totalBottleStock: formType === "BOTOL" ? totalBottleStock : 0,
      };

      const url = editingId
        ? `/api/admin/warehouse/products/${editingId}`
        : "/api/admin/warehouse/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan produk");

      setModalOpen(false);
      setActiveTab(formType);
      await loadProducts();
      window.dispatchEvent(new Event("uchi:refresh-alerts"));
      await showSuccessAlert(
        "Berhasil!",
        editingId
          ? `Produk ${name.trim()} berhasil diperbarui.`
          : `Produk ${name.trim()} berhasil ditambahkan ke gudang.`
      );
    } catch (err) {
      await showErrorAlert(
        "Gagal!",
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: WarehouseProductRow) {
    const ok = await showConfirmAlert({
      title: `Hapus ${row.name}?`,
      text: "Produk akan dinonaktifkan dari gudang. Riwayat transaksi & restok lama tetap tersimpan.",
      confirmText: "Ya, Hapus",
      destructive: true,
    });
    if (!ok) return;

    const res = await fetch(`/api/admin/warehouse/products/${row.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const d = await res.json();
      await showErrorAlert("Gagal!", d.error || "Gagal menghapus produk");
      return;
    }

    await loadProducts();
    window.dispatchEvent(new Event("uchi:refresh-alerts"));
    await showSuccessAlert("Berhasil!", `Produk ${row.name} berhasil dihapus.`);
  }

  function handleSort(field: string) {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
    setPage(1);
  }

  return (
    <div className="space-y-5">
      {/* Header Action Area above Tabs (DEC-01) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCDFE5] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative min-w-[210px] flex-1 max-w-md">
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
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter status stok"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
          >
            <option value="ALL">Status: Semua</option>
            <option value="AMAN">Stok Aman</option>
            <option value="MENIPIS">Menipis</option>
            <option value="HABIS">Habis</option>
          </select>

          <button
            type="button"
            onClick={() => setShowBuyPrice((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#DCDFE5] bg-white px-3.5 text-xs font-medium text-[#414D5D] hover:bg-[#F9FAFB]"
          >
            {showBuyPrice ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span>{showBuyPrice ? "Sembunyikan Harga Beli" : "Tampilkan Harga Beli"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Restok Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setRestockMenuOpen((v) => !v);
                setAddMenuOpen(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#18469E] bg-white px-4 text-sm font-semibold text-[#18469E] transition hover:bg-[#E6EFFE]"
            >
              <span>Restok</span>
              <ChevronDown className="h-4 w-4" />
            </button>

            {restockMenuOpen ? (
              <div className="absolute right-0 z-30 mt-2 w-48 rounded-xl border border-[#DCDFE5] bg-white p-1.5 shadow-xl">
                <Link
                  href="/admin/restock/warehouse"
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#192434] hover:bg-[#E6EFFE] hover:text-[#18469E]"
                >
                  Restok Gudang
                </Link>
                <Link
                  href="/admin/restock/branch"
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#192434] hover:bg-[#E6EFFE] hover:text-[#18469E]"
                >
                  Restok Cabang
                </Link>
              </div>
            ) : null}
          </div>

          {/* + Tambah Produk Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAddMenuOpen((v) => !v);
                setRestockMenuOpen(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-4 text-sm font-semibold text-white transition hover:bg-[#12367C]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Produk</span>
              <ChevronDown className="h-4 w-4" />
            </button>

            {addMenuOpen ? (
              <div className="absolute right-0 z-30 mt-2 w-48 rounded-xl border border-[#DCDFE5] bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => openCreateModal("LITER")}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#192434] hover:bg-[#E6EFFE] hover:text-[#18469E]"
                >
                  Produk Liter (ml)
                </button>
                <button
                  type="button"
                  onClick={() => openCreateModal("BOTOL")}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#192434] hover:bg-[#E6EFFE] hover:text-[#18469E]"
                >
                  Produk Botol (pcs)
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Tabs (Produk Liter vs Produk Botol) */}
      <div className="flex border-b border-[#DCDFE5]">
        {(["LITER", "BOTOL"] as const).map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setPage(1);
              }}
              className={`min-h-[44px] border-b-2 px-6 text-sm font-semibold transition ${
                active
                  ? "border-[#18469E] text-[#18469E]"
                  : "border-transparent text-[#5B6676] hover:text-[#192434]"
              }`}
            >
              {tab === "LITER" ? "Produk Liter" : "Produk Botol"}
            </button>
          );
        })}
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={5} cols={activeTab === "LITER" ? 8 : 5} />
      ) : rows.length === 0 ? (
        <EmptyState
          mode={meta.totalInDatabase === 0 ? "database-empty" : "search-empty"}
          actionLabel={`+ Tambah ${activeTab === "LITER" ? "Produk Liter" : "Produk Botol"}`}
          onAction={() => openCreateModal(activeTab)}
          onResetFilter={() => {
            setQ("");
            setStockStatus("ALL");
            setPage(1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="bg-[#BACFFC] text-[#192434]">
                <tr>
                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Nama Produk"
                      field="name"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>

                  {activeTab === "LITER" ? (
                    <>
                      <th className="px-3 py-3.5 text-center font-semibold">100ml</th>
                      <th className="px-3 py-3.5 text-center font-semibold">200ml</th>
                      <th className="px-3 py-3.5 text-center font-semibold">250ml</th>
                      <th className="px-3 py-3.5 text-center font-semibold">Manual</th>
                    </>
                  ) : (
                    <th className="px-4 py-3.5 font-semibold">Satuan / Ukuran</th>
                  )}

                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Total Stok"
                      field="totalStock"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>

                  {showBuyPrice ? (
                    <th className="px-4 py-3.5 font-semibold">Harga Beli</th>
                  ) : null}

                  <th className="px-4 py-3.5">
                    <SortableHeader
                      label="Harga Jual"
                      field="sellPrice"
                      activeSortBy={sortBy}
                      activeSortDir={sortDir}
                      onSort={handleSort}
                    />
                  </th>

                  <th className="px-4 py-3.5 text-center font-semibold">Aktivitas</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#DCDFE5] text-[#414D5D]">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F9FAFB]">
                    <td className="max-w-[240px] px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#DCDFE5] bg-[#F9FAFB]">
                          {row.imageUrl ? (
                            <img
                              src={row.imageUrl}
                              alt={row.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#76818F]">
                              <Package className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Tooltip content={row.name}>
                            <span className="block max-w-[160px] truncate font-semibold text-[#192434]">
                              {row.name}
                            </span>
                          </Tooltip>
                          {row.stockStatus === "HABIS" ? (
                            <span className="inline-block rounded-full bg-[#FEECEE] px-2 py-0.5 text-[11px] font-semibold text-[#D91B23]">
                              Habis
                            </span>
                          ) : row.stockStatus === "MENIPIS" ? (
                            <span className="inline-block rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                              Menipis
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    {activeTab === "LITER" ? (
                      <>
                        <td className="px-3 py-3.5 text-center font-mono tabular-nums">
                          {row.qty100ml}
                        </td>
                        <td className="px-3 py-3.5 text-center font-mono tabular-nums">
                          {row.qty200ml}
                        </td>
                        <td className="px-3 py-3.5 text-center font-mono tabular-nums">
                          {row.qty250ml}
                        </td>
                        <td className="px-3 py-3.5 text-center font-mono tabular-nums">
                          {formatNumber(row.manualMl)} ml
                        </td>
                      </>
                    ) : (
                      <td className="px-4 py-3.5 text-[#414D5D]">
                        {row.bottleUnitLabel || "Botol"}
                      </td>
                    )}

                    <td className="px-4 py-3.5 font-mono font-bold tabular-nums text-[#192434]">
                      {formatNumber(row.totalStock)}{" "}
                      {activeTab === "LITER" ? "ml" : "pcs"}
                    </td>

                    {showBuyPrice ? (
                      <td className="px-4 py-3.5 font-mono tabular-nums text-[#5B6676]">
                        {formatRupiah(row.buyPrice)}
                      </td>
                    ) : null}

                    <td className="px-4 py-3.5 font-mono font-semibold tabular-nums text-[#192434]">
                      {formatRupiah(row.sellPrice)}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(row)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#18469E] px-3 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#FEECEE] px-3 text-xs font-semibold text-[#D91B23] hover:bg-[#EA1C24] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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

      {/* Modal Tambah / Ubah Produk (Liter vs Botol separated) */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#DCDFE5] pb-4">
              <div>
                <p className="text-xs font-medium text-[#5B6676]">
                  Gudang &gt; {formType === "LITER" ? "Produk Liter" : "Produk Botol"} &gt;{" "}
                  {editingId ? "Ubah Produk" : "Tambah Produk"}
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-[#192434]">
                  {editingId ? "Ubah" : "Tambah"}{" "}
                  {formType === "LITER" ? "Produk Liter" : "Produk Botol"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-5">
              {/* Photo + Name row */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-[160px_1fr]">
                <div className="space-y-2">
                  <div className="aspect-square w-full overflow-hidden rounded-xl border border-[#DCDFE5] bg-[#F9FAFB]">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={name || "Preview"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-[#76818F]">
                        <Package className="h-8 w-8" />
                        <span className="mt-1 text-xs">Belum ada foto</span>
                      </div>
                    )}
                  </div>
                  <label className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#18469E] px-3 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? "Mengunggah..." : "Upload Foto"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                      Nama Produk <span className="text-[#EA1C24]">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={
                        formType === "LITER"
                          ? "Contoh: Al. Black Flower"
                          : "Contoh: Botol BT 01 50ML"
                      }
                      className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
                    />
                    {name.trim().length < 2 ? (
                      <p className="mt-1 text-xs text-[#EA1C24]">
                        Nama produk wajib diisi (min. 2 karakter).
                      </p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                        Harga Beli (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={buyPrice}
                        onChange={(e) => setBuyPrice(Math.max(0, Number(e.target.value) || 0))}
                        className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 font-mono text-sm tabular-nums text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                        Harga Jual (Rp) <span className="text-[#EA1C24]">*</span>
                      </label>
                      <input
                        type="number"
                        min={100}
                        value={sellPrice}
                        onChange={(e) => setSellPrice(Math.max(0, Number(e.target.value) || 0))}
                        className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 font-mono text-sm tabular-nums text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
                      />
                      {sellPrice < 100 ? (
                        <p className="mt-1 text-xs text-[#EA1C24]">Minimal Rp 100.</p>
                      ) : null}
                    </div>
                  </div>

                  {formType === "LITER" ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#192434]">
                          Takaran Jual POS (ml)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={sellUnitMl}
                          onChange={(e) =>
                            setSellUnitMl(Math.max(1, Number(e.target.value) || 100))
                          }
                          className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#192434]">
                          Min. Stok Gudang (ml)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={minStockWarehouse}
                          onChange={(e) =>
                            setMinStockWarehouse(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#192434]">
                          Min. Stok Cabang (ml)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={minStockBranch}
                          onChange={(e) =>
                            setMinStockBranch(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#192434]">
                          Satuan / Ukuran
                        </label>
                        <input
                          type="text"
                          value={bottleUnitLabel}
                          onChange={(e) => setBottleUnitLabel(e.target.value)}
                          placeholder="Botol 50ML"
                          className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#192434]">
                          Min. Stok Gudang (pcs)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={minStockWarehouse}
                          onChange={(e) =>
                            setMinStockWarehouse(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#192434]">
                          Min. Stok Cabang (pcs)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={minStockBranch}
                          onChange={(e) =>
                            setMinStockBranch(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Stock Section */}
              {formType === "LITER" ? (
                <div className="rounded-xl border border-[#DCDFE5] bg-[#F9FAFB] p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#192434]">
                      Stok Gudang (Wadah Liter)
                    </h3>
                    <span className="rounded-lg bg-[#E6EFFE] px-3 py-1 font-mono text-xs font-bold tabular-nums text-[#18469E]">
                      Total: {formatNumber(computedLiterTotal)} ml
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#414D5D]">
                        Wadah 100ml (qty)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={qty100ml}
                        onChange={(e) => setQty100ml(Math.max(0, Number(e.target.value) || 0))}
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#414D5D]">
                        Wadah 200ml (qty)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={qty200ml}
                        onChange={(e) => setQty200ml(Math.max(0, Number(e.target.value) || 0))}
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#414D5D]">
                        Wadah 250ml (qty)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={qty250ml}
                        onChange={(e) => setQty250ml(Math.max(0, Number(e.target.value) || 0))}
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#414D5D]">
                        Manual (ml)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={manualMl}
                        onChange={(e) => setManualMl(Math.max(0, Number(e.target.value) || 0))}
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#DCDFE5] bg-[#F9FAFB] p-4">
                  <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                    Total Stok Botol (pcs) <span className="text-[#EA1C24]">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={totalBottleStock}
                    onChange={(e) =>
                      setTotalBottleStock(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="h-11 w-full max-w-xs rounded-lg border border-[#A9B1BC] bg-white px-3.5 font-mono text-sm tabular-nums"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-[#DCDFE5] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] rounded-lg bg-[#EA1C24] px-5 text-sm font-medium text-white hover:bg-[#D91B23]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isFormValid || saving}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 text-sm font-medium text-white hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>Simpan Produk</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
