"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import {
  formatCashierDisplayName,
  formatDateTimeTable,
  formatOrderCode,
  formatRupiah,
  formatUnitStock,
} from "@/lib/domain";
import { showConfirmAlert, showErrorAlert, showSuccessAlert } from "@/lib/client/swal";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardGridSkeleton } from "@/components/ui/SkeletonRows";
import { ReceiptPrintModal, type ReceiptTransactionData } from "./ReceiptPrintModal";
import { Tooltip } from "@/components/ui/Tooltip";

interface PosProduct {
  id: string;
  name: string;
  type: "LITER" | "BOTOL";
  imageUrl: string | null;
  bottleUnitLabel: string | null;
  sellUnitMl: number;
  sellPrice: number;
  totalStock: number;
  minStock: number;
  soldCount: number;
}

interface CartItem {
  product: PosProduct;
  quantity: number;
}

interface PosWorkspaceProps {
  user: {
    id: string;
    name: string;
    role: "ADMIN" | "KARYAWAN";
  };
  branches: Array<{ id: string; name: string; address: string }>;
  initialBranchId: string;
}

export function PosWorkspace({ user, branches, initialBranchId }: PosWorkspaceProps) {
  const [branchId, setBranchId] = useState(initialBranchId);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "LITER" | "BOTOL">("ALL");
  const [sortBy, setSortBy] = useState<"bestseller" | "stock_desc" | "name_asc">("bestseller");

  const [products, setProducts] = useState<PosProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0);
  const [showAdjustments, setShowAdjustments] = useState(false);

  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [receiptTx, setReceiptTx] = useState<ReceiptTransactionData | null>(null);

  const activeBranch = branches.find((b) => b.id === branchId) ?? branches[0];

  const loadProducts = useCallback(async () => {
    if (!branchId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        branchId,
        q,
        type: typeFilter,
        sort: sortBy,
      });
      const res = await fetch(`/api/pos/products?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setProducts(data.products ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [branchId, q, typeFilter, sortBy]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadProducts();
    }, 150);
    return () => clearTimeout(t);
  }, [loadProducts]);

  function getMaxSellableQty(p: PosProduct): number {
    const unitSize = p.type === "LITER" ? p.sellUnitMl : 1;
    return Math.floor(p.totalStock / Math.max(1, unitSize));
  }

  function addToCart(p: PosProduct) {
    const maxQty = getMaxSellableQty(p);
    if (maxQty <= 0) return;

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === p.id);
      if (idx === -1) {
        return [...prev, { product: p, quantity: 1 }];
      }
      const existing = prev[idx];
      if (existing.quantity >= maxQty) {
        showErrorAlert(
          "Batas Stok",
          `Stok ${p.name} di ${activeBranch?.name ?? "cabang"} maksimal ${maxQty} unit (${formatUnitStock(p.totalStock, p.type)}).`
        );
        return prev;
      }
      const next = [...prev];
      next[idx] = { ...existing, quantity: existing.quantity + 1 };
      return next;
    });
  }

  function updateQty(productId: string, nextQty: number) {
    setCart((prev) => {
      const target = prev.find((c) => c.product.id === productId);
      if (!target) return prev;
      if (nextQty <= 0) {
        return prev.filter((c) => c.product.id !== productId);
      }
      const maxQty = getMaxSellableQty(target.product);
      const clamped = Math.min(maxQty, nextQty);
      if (nextQty > maxQty) {
        showErrorAlert(
          "Stok Tidak Cukup",
          `Maksimal pembelian ${target.product.name} saat ini adalah ${maxQty} unit.`
        );
      }
      return prev.map((c) =>
        c.product.id === productId ? { ...c, quantity: clamped } : c
      );
    });
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((c) => c.product.id !== productId));
  }

  async function handleClearCart() {
    if (cart.length === 0) return;
    const ok = await showConfirmAlert({
      title: "Batalkan Pesanan?",
      text: "Seluruh item di Detail Pesanan akan dikosongkan.",
      confirmText: "Ya, Kosongkan",
      destructive: true,
    });
    if (ok) {
      setCart([]);
      setDiscountAmount(0);
      setTaxPercent(0);
    }
  }

  const totals = useMemo(() => {
    const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
    const subtotal = cart.reduce((s, i) => s + i.product.sellPrice * i.quantity, 0);
    const appliedDiscount = Math.min(subtotal, Math.max(0, discountAmount));
    const taxable = Math.max(0, subtotal - appliedDiscount);
    const taxAmount = Math.round((taxable * Math.max(0, taxPercent)) / 100);
    const grandTotal = taxable + taxAmount;
    return { totalItems, subtotal, appliedDiscount, taxAmount, grandTotal };
  }, [cart, discountAmount, taxPercent]);

  const cartQtyMap = useMemo(
    () => new Map(cart.map((c) => [c.product.id, c.quantity])),
    [cart]
  );

  async function handleCheckoutSubmit() {
    if (cart.length === 0 || checkingOut) return;
    setCheckingOut(true);
    try {
      const res = await fetch("/api/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
          discountAmount,
          taxPercent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        await showErrorAlert("Gagal!", data.error || "Checkout gagal diproses");
        await loadProducts();
        return;
      }

      setSummaryModalOpen(false);
      setMobileCartOpen(false);
      setCart([]);
      setDiscountAmount(0);
      setTaxPercent(0);

      await loadProducts();
      window.dispatchEvent(new Event("uchi:refresh-alerts"));

      await showSuccessAlert(
        "Berhasil!",
        `Transaksi ${data.transaction.orderCode} berhasil disimpan.`
      );
      setReceiptTx(data.transaction);
    } catch {
      await showErrorAlert("Gagal!", "Terjadi kesalahan jaringan saat checkout.");
    } finally {
      setCheckingOut(false);
    }
  }

  const previewOrderCode = formatOrderCode(new Date(), 1, Math.max(1, totals.totalItems));
  const hasFilters = q.trim().length > 0 || typeFilter !== "ALL";

  const orderPanelContent = (
    <div className="flex h-full flex-col rounded-xl border border-[#DCDFE5] bg-white">
      <div className="flex items-center justify-between border-b border-[#DCDFE5] px-4 py-3.5">
        <h2 className="font-display text-lg font-bold text-[#192434]">Detail Pesanan</h2>
        <button
          type="button"
          onClick={handleClearCart}
          disabled={cart.length === 0}
          className="text-sm font-semibold text-[#EA1C24] hover:underline disabled:cursor-not-allowed disabled:opacity-40"
        >
          Batalkan
        </button>
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#F9FAFB] text-[#76818F]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <p className="text-sm font-medium text-[#5B6676]">Belum ada pesanan</p>
          <p className="mt-1 text-xs text-[#76818F]">
            Pilih kartu parfum di sebelah kiri untuk menambahkan ke keranjang.
          </p>
        </div>
      ) : (
        <div className="flex-1 divide-y divide-[#DCDFE5] overflow-y-auto px-4">
          {cart.map((item) => {
            const maxQty = getMaxSellableQty(item.product);
            const lineTotal = item.product.sellPrice * item.quantity;
            return (
              <div key={item.product.id} className="py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#192434]">
                      {item.product.name}
                    </p>
                    <p className="font-mono text-xs text-[#5B6676] tabular-nums">
                      {formatRupiah(item.product.sellPrice)} ·{" "}
                      {item.product.type === "LITER"
                        ? `${item.product.sellUnitMl} ml/unit`
                        : "per botol"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product.id)}
                    aria-label={`Hapus ${item.product.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#EA1C24] hover:bg-[#FEECEE]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, item.quantity - 1)}
                      aria-label="Kurangi jumlah"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCDFE5] bg-white text-[#192434] transition hover:bg-[#E6EFFE] hover:text-[#18469E]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={maxQty}
                      value={item.quantity}
                      onChange={(e) => updateQty(item.product.id, Number(e.target.value) || 1)}
                      aria-label={`Jumlah ${item.product.name}`}
                      className="h-9 w-12 rounded-lg border border-[#DCDFE5] text-center font-mono text-sm font-semibold tabular-nums text-[#192434] focus:border-[#18469E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, item.quantity + 1)}
                      disabled={item.quantity >= maxQty}
                      aria-label="Tambah jumlah"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#18469E] text-white transition hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <span className="font-mono text-sm font-bold tabular-nums text-[#192434]">
                    {formatRupiah(lineTotal)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-[#DCDFE5] bg-[#F9FAFB]/60 p-4 space-y-2.5">
        {cart.length > 0 ? (
          <div>
            <button
              type="button"
              onClick={() => setShowAdjustments((v) => !v)}
              className="text-xs font-medium text-[#18469E] hover:underline"
            >
              {showAdjustments ? "Sembunyikan Diskon / Pajak" : "+ Tambah Diskon / Pajak (Opsional)"}
            </button>

            {showAdjustments ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5B6676]">
                    Diskon (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="h-9 w-full rounded-lg border border-[#A9B1BC] bg-white px-2.5 font-mono text-xs tabular-nums text-[#192434]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#5B6676]">
                    Pajak (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="h-9 w-full rounded-lg border border-[#A9B1BC] bg-white px-2.5 font-mono text-xs tabular-nums text-[#192434]"
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-[#5B6676]">
            <span>Jumlah</span>
            <span className="font-mono font-semibold tabular-nums text-[#192434]">
              {totals.totalItems} item
            </span>
          </div>
          <div className="flex justify-between text-[#5B6676]">
            <span>Sub Total</span>
            <span className="font-mono font-semibold tabular-nums text-[#192434]">
              {formatRupiah(totals.subtotal)}
            </span>
          </div>
          {totals.appliedDiscount > 0 ? (
            <div className="flex justify-between text-[#15803D]">
              <span>Diskon</span>
              <span className="font-mono font-semibold tabular-nums">
                -{formatRupiah(totals.appliedDiscount)}
              </span>
            </div>
          ) : null}
          {totals.taxAmount > 0 ? (
            <div className="flex justify-between text-[#5B6676]">
              <span>Pajak ({taxPercent}%)</span>
              <span className="font-mono font-semibold tabular-nums text-[#192434]">
                {formatRupiah(totals.taxAmount)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-[#DCDFE5] pt-2 text-base font-bold text-[#192434]">
            <span>Total</span>
            <span className="font-mono tabular-nums">{formatRupiah(totals.grandTotal)}</span>
          </div>
        </div>

        <button
          type="button"
          disabled={cart.length === 0}
          onClick={() => setSummaryModalOpen(true)}
          className="flex min-h-[48px] w-full items-center justify-center rounded-lg bg-[#18469E] text-sm font-semibold text-white transition hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
        >
          Checkout
        </button>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-6 pb-24 lg:grid-cols-[1fr_340px] lg:pb-0">
      {/* Left Catalog Column */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCDFE5] bg-white p-3.5">
          {user.role === "ADMIN" ? (
            <select
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setCart([]);
              }}
              aria-label="Pilih Cabang POS"
              className="h-11 rounded-lg border border-[#DCDFE5] bg-[#E6EFFE] px-3 text-sm font-semibold text-[#18469E] focus:border-[#18469E] focus:outline-none"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  Cabang: {b.name}
                </option>
              ))}
            </select>
          ) : null}

          <div className="relative min-w-[210px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#76818F]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari parfum atau botol..."
              className="h-11 w-full rounded-lg border border-[#DCDFE5] bg-white pr-3.5 pl-10 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "ALL" | "LITER" | "BOTOL")}
            aria-label="Filter jenis produk"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
          >
            <option value="ALL">Semua Jenis</option>
            <option value="LITER">Produk Liter</option>
            <option value="BOTOL">Produk Botol</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "bestseller" | "stock_desc" | "name_asc")
            }
            aria-label="Urutkan produk"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
          >
            <option value="bestseller">Urutkan: Terlaris</option>
            <option value="stock_desc">Stok Terbanyak</option>
            <option value="name_asc">Nama A–Z</option>
          </select>
        </div>

        {loading ? (
          <CardGridSkeleton count={6} />
        ) : products.length === 0 ? (
          <EmptyState
            mode={hasFilters ? "search-empty" : "database-empty"}
            onResetFilter={() => {
              setQ("");
              setTypeFilter("ALL");
              setSortBy("bestseller");
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => {
              const inCartQty = cartQtyMap.get(product.id) ?? 0;
              const maxQty = getMaxSellableQty(product);
              const outOfStock = maxQty <= 0;

              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product)}
                  className={`group relative flex flex-col overflow-hidden rounded-xl border bg-white p-3 text-left transition ${
                    outOfStock
                      ? "cursor-not-allowed border-[#DCDFE5] opacity-55"
                      : inCartQty > 0
                        ? "border-2 border-[#18469E] shadow-sm"
                        : "border-[#DCDFE5] hover:border-[#18469E]/60"
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#F9FAFB]">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#76818F]">
                        <Package className="h-10 w-10" />
                      </div>
                    )}

                    {inCartQty > 0 ? (
                      <span className="absolute top-2 right-2 flex h-8 min-w-[32px] items-center justify-center rounded-full bg-[#18469E] px-2 font-mono text-xs font-bold tabular-nums text-white shadow">
                        {inCartQty}
                      </span>
                    ) : null}

                    {outOfStock ? (
                      <span className="absolute top-2 left-2 rounded-full bg-[#FEECEE] px-2.5 py-1 text-xs font-semibold text-[#D91B23]">
                        Stok Habis
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 space-y-1">
                    <Tooltip content={product.name}>
                      <h3 className="truncate font-display text-sm font-semibold text-[#192434]">
                        {product.name}
                      </h3>
                    </Tooltip>
                    <p className="font-mono text-base font-bold tabular-nums text-[#192434]">
                      {formatRupiah(product.sellPrice)}
                      <span className="ml-1 text-xs font-normal text-[#5B6676]">
                        / {product.type === "LITER" ? `${product.sellUnitMl}ml` : "botol"}
                      </span>
                    </p>
                    <p className="text-xs text-[#5B6676] tabular-nums">
                      Tersedia {formatUnitStock(product.totalStock, product.type)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop / Tablet Landscape Sticky Detail Pesanan */}
      <div className="hidden lg:block">
        <div className="sticky top-28 h-[calc(100dvh-140px)]">{orderPanelContent}</div>
      </div>

      {/* Mobile Sticky Summary Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCDFE5] bg-white p-3 shadow-lg lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#5B6676]">{totals.totalItems} item dipilih</p>
            <p className="font-mono text-base font-bold tabular-nums text-[#192434]">
              {formatRupiah(totals.grandTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="min-h-[44px] rounded-lg bg-[#18469E] px-5 text-sm font-semibold text-white"
          >
            Lihat Pesanan
          </button>
        </div>
      </div>

      {mobileCartOpen ? (
        <div className="fixed inset-0 z-50 flex items-end bg-[#192434]/45 lg:hidden">
          <div className="max-h-[88dvh] w-full overflow-hidden rounded-t-2xl bg-white">
            <div className="flex justify-end px-3 pt-2">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6676]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="h-[78dvh] p-2">{orderPanelContent}</div>
          </div>
        </div>
      ) : null}

      {/* Rangkuman Pesanan Confirmation Modal */}
      {summaryModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DCDFE5] pb-4">
              <h2 className="font-display text-lg font-bold text-[#192434]">
                Rangkuman Pesanan
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSummaryModalOpen(false)}
                  className="min-h-[40px] rounded-lg bg-[#EA1C24] px-4 text-sm font-medium text-white hover:bg-[#D91B23]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={checkingOut}
                  onClick={handleCheckoutSubmit}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#18469E] px-4 text-sm font-medium text-white hover:bg-[#12367C] disabled:bg-[#C4CAD4]"
                >
                  {checkingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>Cetak Nota</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F9FAFB] p-3.5 text-xs">
              <div>
                <span className="text-[#5B6676]">Tanggal</span>
                <p className="mt-0.5 font-mono font-semibold text-[#192434]">
                  {formatDateTimeTable(new Date())}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Estimasi ID Pesanan</span>
                <p className="mt-0.5 font-mono font-semibold text-[#18469E]">
                  {previewOrderCode}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Kasir</span>
                <p className="mt-0.5 font-semibold text-[#192434]">
                  {formatCashierDisplayName(user.name, user.role)}
                </p>
              </div>
              <div>
                <span className="text-[#5B6676]">Cabang</span>
                <p className="mt-0.5 font-semibold text-[#192434]">
                  {activeBranch?.name ?? "-"}
                </p>
              </div>
            </div>

            <div className="mt-4 max-h-60 divide-y divide-[#DCDFE5] overflow-y-auto rounded-xl border border-[#DCDFE5]">
              {cart.map((c) => (
                <div
                  key={c.product.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#192434]">{c.product.name}</p>
                    <p className="text-xs text-[#5B6676]">
                      {c.quantity} x {formatRupiah(c.product.sellPrice)}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#192434]">
                    {formatRupiah(c.product.sellPrice * c.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1 border-t border-[#DCDFE5] pt-3 text-sm">
              <div className="flex justify-between text-[#5B6676]">
                <span>Sub Total ({totals.totalItems} item)</span>
                <span className="font-mono tabular-nums">{formatRupiah(totals.subtotal)}</span>
              </div>
              {totals.appliedDiscount > 0 ? (
                <div className="flex justify-between text-[#15803D]">
                  <span>Diskon</span>
                  <span className="font-mono tabular-nums">
                    -{formatRupiah(totals.appliedDiscount)}
                  </span>
                </div>
              ) : null}
              {totals.taxAmount > 0 ? (
                <div className="flex justify-between text-[#5B6676]">
                  <span>Pajak ({taxPercent}%)</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totals.taxAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between pt-1 text-base font-bold text-[#192434]">
                <span>Total Bayar</span>
                <span className="font-mono tabular-nums">{formatRupiah(totals.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ReceiptPrintModal
        open={Boolean(receiptTx)}
        transaction={receiptTx}
        onClose={() => setReceiptTx(null)}
      />
    </div>
  );
}
