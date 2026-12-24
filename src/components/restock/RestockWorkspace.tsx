"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Select from "react-select";
import {
  AlertCircle,
  Loader2,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  computeLiterTotalMl,
  formatNumber,
  formatRupiah,
  validateWarehouseDeduction,
} from "@/lib/domain";
import { showConfirmAlert, showErrorAlert, showSuccessAlert } from "@/lib/client/swal";

interface WarehouseProductItem {
  id: string;
  name: string;
  type: "LITER" | "BOTOL";
  imageUrl: string | null;
  sellPrice: number;
  qty100ml: number;
  qty200ml: number;
  qty250ml: number;
  manualMl: number;
  totalStock: number;
}

interface BranchOption {
  id: string;
  name: string;
}

interface StagingRestockRow {
  localId: string;
  productId: string;
  productName: string;
  type: "LITER" | "BOTOL";
  sellPrice: number;
  delta100ml: number;
  delta200ml: number;
  delta250ml: number;
  deltaManualMl: number;
  deltaBottleQty: number;
  deltaTotal: number;
}

interface RestockWorkspaceProps {
  mode: "WAREHOUSE" | "BRANCH";
}

export function RestockWorkspace({ mode }: RestockWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const draftKey =
    mode === "WAREHOUSE"
      ? "uchi_restock_draft_warehouse"
      : "uchi_restock_draft_branch";

  const [products, setProducts] = useState<WarehouseProductItem[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [branchId, setBranchId] = useState("");
  const [note, setNote] = useState("");
  const [staging, setStaging] = useState<StagingRestockRow[]>([]);
  const [hasDraftBanner, setHasDraftBanner] = useState(false);

  // Item Input Form
  const [selectedProductId, setSelectedProductId] = useState("");
  const [editingLocalId, setEditingLocalId] = useState<string | null>(null);
  const [delta100ml, setDelta100ml] = useState(0);
  const [delta200ml, setDelta200ml] = useState(0);
  const [delta250ml, setDelta250ml] = useState(0);
  const [deltaManualMl, setDeltaManualMl] = useState(0);
  const [deltaBottleQty, setDeltaBottleQty] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadInit() {
      setLoadingInit(true);
      try {
        const [prodRes, branchRes] = await Promise.all([
          fetch("/api/admin/warehouse/products?all=true", { cache: "no-store" }),
          mode === "BRANCH"
            ? fetch("/api/admin/branches", { cache: "no-store" })
            : Promise.resolve(null),
        ]);

        const prodData = await prodRes.json();
        const loadedProducts: WarehouseProductItem[] = prodData.data ?? [];
        setProducts(loadedProducts);

        let loadedBranches: BranchOption[] = [];
        if (branchRes) {
          const bData = await branchRes.json();
          loadedBranches = bData.data ?? [];
          setBranches(loadedBranches);
        }

        // Restore local draft if any
        const rawDraft = localStorage.getItem(draftKey);
        if (rawDraft) {
          try {
            const parsed = JSON.parse(rawDraft) as {
              branchId?: string;
              note?: string;
              staging?: StagingRestockRow[];
            };
            if (parsed.staging && parsed.staging.length > 0) {
              setStaging(parsed.staging);
              if (parsed.note) setNote(parsed.note);
              if (parsed.branchId) setBranchId(parsed.branchId);
              setHasDraftBanner(true);
            }
          } catch {
            localStorage.removeItem(draftKey);
          }
        }

        const qBranch = searchParams.get("branchId");
        const qProduct = searchParams.get("productId");

        if (mode === "BRANCH") {
          if (qBranch && loadedBranches.some((b) => b.id === qBranch)) {
            setBranchId(qBranch);
          } else if (loadedBranches.length > 0) {
            setBranchId((prev) => prev || loadedBranches[0].id);
          }
        }

        if (qProduct && loadedProducts.some((p) => p.id === qProduct)) {
          setSelectedProductId(qProduct);
        }
      } finally {
        setLoadingInit(false);
      }
    }

    loadInit();
  }, [draftKey, mode, searchParams]);

  // Persist draft automatically (DEC-06)
  useEffect(() => {
    if (loadingInit) return;
    if (staging.length === 0 && !note.trim()) {
      localStorage.removeItem(draftKey);
      return;
    }
    localStorage.setItem(
      draftKey,
      JSON.stringify({ branchId, note, staging })
    );
  }, [branchId, note, staging, draftKey, loadingInit]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  );

  // Remaining warehouse stock after already queued staging items (excluding currently edited row)
  const remainingWarehouseForSelected = useMemo(() => {
    if (!selectedProduct) return null;
    const queuedForSame = staging.filter(
      (s) => s.productId === selectedProduct.id && s.localId !== editingLocalId
    );
    const used100 = queuedForSame.reduce((s, r) => s + r.delta100ml, 0);
    const used200 = queuedForSame.reduce((s, r) => s + r.delta200ml, 0);
    const used250 = queuedForSame.reduce((s, r) => s + r.delta250ml, 0);
    const usedMan = queuedForSame.reduce((s, r) => s + r.deltaManualMl, 0);
    const usedTot = queuedForSame.reduce((s, r) => s + r.deltaTotal, 0);

    return {
      qty100ml: Math.max(0, selectedProduct.qty100ml - used100),
      qty200ml: Math.max(0, selectedProduct.qty200ml - used200),
      qty250ml: Math.max(0, selectedProduct.qty250ml - used250),
      manualMl: Math.max(0, selectedProduct.manualMl - usedMan),
      totalStock: Math.max(0, selectedProduct.totalStock - usedTot),
    };
  }, [selectedProduct, staging, editingLocalId]);

  const itemDeltaTotal = useMemo(() => {
    if (!selectedProduct) return 0;
    return selectedProduct.type === "LITER"
      ? computeLiterTotalMl({
          qty100ml: delta100ml,
          qty200ml: delta200ml,
          qty250ml: delta250ml,
          manualMl: deltaManualMl,
        })
      : deltaBottleQty;
  }, [selectedProduct, delta100ml, delta200ml, delta250ml, deltaManualMl, deltaBottleQty]);

  const overstockError = useMemo(() => {
    if (mode !== "BRANCH" || !selectedProduct || !remainingWarehouseForSelected) return "";
    if (itemDeltaTotal <= 0) return "";

    const check = validateWarehouseDeduction(
      remainingWarehouseForSelected,
      {
        qty100ml: delta100ml,
        qty200ml: delta200ml,
        qty250ml: delta250ml,
        manualMl: deltaManualMl,
        deltaTotal: itemDeltaTotal,
      },
      selectedProduct.type
    );
    return check.ok ? "" : check.message;
  }, [
    mode,
    selectedProduct,
    remainingWarehouseForSelected,
    itemDeltaTotal,
    delta100ml,
    delta200ml,
    delta250ml,
    deltaManualMl,
  ]);

  const canAddItem =
    Boolean(selectedProduct) && itemDeltaTotal > 0 && overstockError === "";

  function resetItemForm() {
    setSelectedProductId("");
    setEditingLocalId(null);
    setDelta100ml(0);
    setDelta200ml(0);
    setDelta250ml(0);
    setDeltaManualMl(0);
    setDeltaBottleQty(0);
  }

  function handleAddToStaging(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || !canAddItem) return;

    const newRow: StagingRestockRow = {
      localId: editingLocalId ?? crypto.randomUUID(),
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      type: selectedProduct.type,
      sellPrice: selectedProduct.sellPrice,
      delta100ml: selectedProduct.type === "LITER" ? delta100ml : 0,
      delta200ml: selectedProduct.type === "LITER" ? delta200ml : 0,
      delta250ml: selectedProduct.type === "LITER" ? delta250ml : 0,
      deltaManualMl: selectedProduct.type === "LITER" ? deltaManualMl : 0,
      deltaBottleQty: selectedProduct.type === "BOTOL" ? deltaBottleQty : 0,
      deltaTotal: itemDeltaTotal,
    };

    setStaging((prev) =>
      editingLocalId
        ? prev.map((r) => (r.localId === editingLocalId ? newRow : r))
        : [...prev, newRow]
    );
    resetItemForm();
  }

  function handleEditStagingRow(row: StagingRestockRow) {
    setEditingLocalId(row.localId);
    setSelectedProductId(row.productId);
    setDelta100ml(row.delta100ml);
    setDelta200ml(row.delta200ml);
    setDelta250ml(row.delta250ml);
    setDeltaManualMl(row.deltaManualMl);
    setDeltaBottleQty(row.deltaBottleQty);
  }

  function handleRemoveStagingRow(localId: string) {
    setStaging((prev) => prev.filter((r) => r.localId !== localId));
    if (editingLocalId === localId) resetItemForm();
  }

  async function handleDiscardDraft() {
    const ok = await showConfirmAlert({
      title: "Batalkan Draft Restok?",
      text: "Seluruh daftar produk yang akan direstok akan dikosongkan.",
      confirmText: "Ya, Batalkan",
      destructive: true,
    });
    if (!ok) return;
    setStaging([]);
    setNote("");
    setHasDraftBanner(false);
    resetItemForm();
    localStorage.removeItem(draftKey);
  }

  async function handleSubmitRestock() {
    if (staging.length === 0 || submitting) return;
    if (mode === "BRANCH" && !branchId) {
      await showErrorAlert("Cabang Belum Dipilih", "Pilih cabang tujuan terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === "WAREHOUSE"
          ? "/api/admin/restock/warehouse"
          : "/api/admin/restock/branch";

      const payload = {
        ...(mode === "BRANCH" ? { branchId } : {}),
        note: note.trim() || null,
        items: staging.map((s) => ({
          productId: s.productId,
          delta100ml: s.delta100ml,
          delta200ml: s.delta200ml,
          delta250ml: s.delta250ml,
          deltaManualMl: s.deltaManualMl,
          deltaBottleQty: s.deltaBottleQty,
        })),
      };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        await showErrorAlert("Gagal!", data.error || "Restok gagal diproses");
        return;
      }

      localStorage.removeItem(draftKey);
      setStaging([]);
      setNote("");
      setHasDraftBanner(false);
      resetItemForm();
      window.dispatchEvent(new Event("uchi:refresh-alerts"));

      await showSuccessAlert(
        "Berhasil!",
        mode === "WAREHOUSE"
          ? "Restok Gudang Berhasil Dilakukan."
          : "Restok Cabang Berhasil Dilakukan."
      );
      router.push("/admin/history/restock");
      router.refresh();
    } catch {
      await showErrorAlert("Gagal!", "Terjadi kesalahan saat menyimpan restok.");
    } finally {
      setSubmitting(false);
    }
  }

  const selectOptions = products.map((p) => ({
    value: p.id,
    label: `${p.name} (${p.type === "LITER" ? `${formatNumber(p.totalStock)} ml` : `${formatNumber(p.totalStock)} pcs`})`,
  }));

  return (
    <div className="space-y-5">
      {hasDraftBanner ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#18469E]/30 bg-[#E6EFFE] px-4 py-3 text-sm text-[#192434]">
          <span>
            Anda memiliki <strong>draft restok</strong> yang belum diselesaikan dan otomatis dipulihkan.
          </span>
          <button
            type="button"
            onClick={handleDiscardDraft}
            className="inline-flex items-center gap-1.5 font-semibold text-[#D91B23] hover:underline"
          >
            <RotateCcw className="h-4 w-4" />
            Buang Draft
          </button>
        </div>
      ) : null}

      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCDFE5] bg-white p-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#192434]">
            {mode === "WAREHOUSE"
              ? "Restok Gudang Pusat"
              : "Distribusi / Restok Cabang"}
          </h2>
          <p className="text-xs text-[#5B6676]">
            {mode === "WAREHOUSE"
              ? "Penambahan stok bersifat akumulatif (additive-only) ke gudang pusat."
              : "Stok akan dikurangi otomatis dari gudang pusat dan ditambahkan ke cabang tujuan."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={staging.length === 0 && !note.trim()}
            onClick={handleDiscardDraft}
            className="min-h-[44px] rounded-lg bg-[#EA1C24] px-5 text-sm font-medium text-white transition hover:bg-[#D91B23] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={staging.length === 0 || submitting || (mode === "BRANCH" && !branchId)}
            onClick={handleSubmitRestock}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 text-sm font-semibold text-white transition hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>Restok ({staging.length})</span>
          </button>
        </div>
      </div>

      {/* Two-Column Restock Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        {/* Left Column: Branch selector (if BRANCH) + Product Info + Note */}
        <div className="space-y-5">
          {mode === "BRANCH" ? (
            <div className="rounded-xl border border-[#DCDFE5] bg-white p-5">
              <label className="mb-2 block text-sm font-semibold text-[#192434]">
                Pilih Cabang Tujuan <span className="text-[#EA1C24]">*</span>
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="rounded-xl border border-[#DCDFE5] bg-white p-5">
            <h3 className="border-b border-[#DCDFE5] pb-3 font-display text-sm font-bold text-[#192434]">
              Informasi Produk
            </h3>

            {!selectedProduct ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-sm text-[#5B6676]">
                <Package className="mb-2 h-9 w-9 text-[#A9B1BC]" />
                <span>Belum ada produk yang dipilih</span>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#DCDFE5] bg-[#F9FAFB]">
                    {selectedProduct.imageUrl ? (
                      <img
                        src={selectedProduct.imageUrl}
                        alt={selectedProduct.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#76818F]">
                        <Package className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-[#192434]">
                      {selectedProduct.name}
                    </p>
                    <p className="text-xs text-[#5B6676]">
                      Jenis: {selectedProduct.type === "LITER" ? "Produk Liter" : "Produk Botol"}
                    </p>
                    <p className="font-mono text-xs font-semibold text-[#18469E]">
                      {formatRupiah(selectedProduct.sellPrice)}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-[#F9FAFB] p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#5B6676]">Stok Gudang Tersedia:</span>
                    <span className="font-mono font-bold text-[#192434]">
                      {formatNumber(
                        remainingWarehouseForSelected?.totalStock ?? selectedProduct.totalStock
                      )}{" "}
                      {selectedProduct.type === "LITER" ? "ml" : "pcs"}
                    </span>
                  </div>
                  {selectedProduct.type === "LITER" ? (
                    <p className="font-mono text-[11px] text-[#5B6676]">
                      100ml: {remainingWarehouseForSelected?.qty100ml ?? selectedProduct.qty100ml} ·{" "}
                      200ml: {remainingWarehouseForSelected?.qty200ml ?? selectedProduct.qty200ml} ·{" "}
                      250ml: {remainingWarehouseForSelected?.qty250ml ?? selectedProduct.qty250ml} ·{" "}
                      Manual: {remainingWarehouseForSelected?.manualMl ?? selectedProduct.manualMl} ml
                    </p>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#DCDFE5] bg-white p-5">
            <label className="mb-2 block text-sm font-semibold text-[#192434]">
              Catatan Restok (Opsional)
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Pengiriman mingguan dari supplier..."
              className="w-full rounded-lg border border-[#A9B1BC] p-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
            />
          </div>
        </div>

        {/* Right Column: Tambah Produk Restok + Staging Table */}
        <div className="space-y-5">
          <form
            onSubmit={handleAddToStaging}
            className="rounded-xl border border-[#DCDFE5] bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCDFE5] pb-3">
              <h3 className="font-display text-sm font-bold text-[#192434]">
                {editingLocalId ? "Ubah Item Restok" : "Tambah Produk Restok"}
              </h3>
              <Link
                href="/admin/warehouse"
                className="text-xs font-medium text-[#18469E] hover:underline"
              >
                Produk belum terdaftar? Tambah di Gudang &rarr;
              </Link>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                  Nama Produk (Gudang) <span className="text-[#EA1C24]">*</span>
                </label>
                <Select
                  instanceId={`restock-select-${mode}`}
                  isLoading={loadingInit}
                  options={selectOptions}
                  value={selectOptions.find((o) => o.value === selectedProductId) ?? null}
                  onChange={(opt) => {
                    setSelectedProductId(opt?.value ?? "");
                    setDelta100ml(0);
                    setDelta200ml(0);
                    setDelta250ml(0);
                    setDeltaManualMl(0);
                    setDeltaBottleQty(0);
                  }}
                  placeholder="Ketik untuk mencari produk di gudang..."
                  noOptionsMessage={() => "Produk tidak ditemukan di gudang"}
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: 44,
                      borderRadius: 8,
                      borderColor: "#A9B1BC",
                    }),
                  }}
                />
              </div>

              {selectedProduct ? (
                selectedProduct.type === "LITER" ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#414D5D]">
                        Tambah 100ml (qty)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={delta100ml}
                        onChange={(e) =>
                          setDelta100ml(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#414D5D]">
                        Tambah 200ml (qty)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={delta200ml}
                        onChange={(e) =>
                          setDelta200ml(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#414D5D]">
                        Tambah 250ml (qty)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={delta250ml}
                        onChange={(e) =>
                          setDelta250ml(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#414D5D]">
                        Tambah Manual (ml)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={deltaManualMl}
                        onChange={(e) =>
                          setDeltaManualMl(Math.max(0, Number(e.target.value) || 0))
                        }
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#414D5D]">
                      Tambah Jumlah Botol (pcs) <span className="text-[#EA1C24]">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={deltaBottleQty}
                      onChange={(e) =>
                        setDeltaBottleQty(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="h-10 w-full max-w-xs rounded-lg border border-[#A9B1BC] px-3 font-mono text-sm tabular-nums"
                    />
                  </div>
                )
              ) : null}

              {overstockError ? (
                <div className="flex items-start gap-2 rounded-lg border border-[#EA1C24]/30 bg-[#FEECEE] px-3.5 py-2.5 text-xs text-[#D91B23]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{overstockError}</span>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="font-mono text-xs font-semibold text-[#414D5D] tabular-nums">
                  Total penambahan:{" "}
                  <span className="text-[#18469E]">
                    {formatNumber(itemDeltaTotal)}{" "}
                    {selectedProduct?.type === "BOTOL" ? "pcs" : "ml"}
                  </span>
                </p>

                <div className="flex items-center gap-2">
                  {editingLocalId ? (
                    <button
                      type="button"
                      onClick={resetItemForm}
                      className="min-h-[40px] rounded-lg border border-[#DCDFE5] px-4 text-xs font-medium text-[#414D5D]"
                    >
                      Batal Edit
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    disabled={!canAddItem}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#18469E] px-5 text-sm font-semibold text-white transition hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{editingLocalId ? "Simpan Perubahan" : "Tambah ke Daftar"}</span>
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Staging Table */}
          <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
            <div className="border-b border-[#DCDFE5] px-5 py-3.5">
              <h3 className="font-display text-sm font-bold text-[#192434]">
                Daftar Produk Restok ({staging.length})
              </h3>
            </div>

            {staging.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-[#5B6676]">
                Belum ada produk di daftar restok. Tambahkan melalui form di atas.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-[#BACFFC] text-[#192434]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Nama Produk</th>
                      <th className="px-4 py-3 font-semibold">Total Tambahan</th>
                      <th className="px-4 py-3 font-semibold">Harga Jual</th>
                      <th className="px-4 py-3 text-center font-semibold">Aktivitas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCDFE5] text-[#414D5D]">
                    {staging.map((row) => (
                      <tr key={row.localId} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3 font-semibold text-[#192434]">
                          {row.productName}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold tabular-nums text-[#18469E]">
                          +{formatNumber(row.deltaTotal)}{" "}
                          {row.type === "LITER" ? "ml" : "pcs"}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#192434]">
                          {formatRupiah(row.sellPrice)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEditStagingRow(row)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#18469E] px-3 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Ubah</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStagingRow(row.localId)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#FEECEE] px-3 text-xs font-semibold text-[#D91B23] hover:bg-[#EA1C24] hover:text-white"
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
