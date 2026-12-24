"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2, Package, Search, Store, Upload, Users } from "lucide-react";
import { formatRupiah, formatUnitStock } from "@/lib/domain";
import { showErrorAlert, showSuccessAlert } from "@/lib/client/swal";
import { EmptyState } from "@/components/ui/EmptyState";

interface BranchDetail {
  id: string;
  name: string;
  address: string;
  imageUrl: string | null;
  staff: Array<{
    user: { id: string; name: string; email: string; avatarUrl: string | null };
  }>;
  stocks: Array<{
    id: string;
    totalStock: number;
    minStock: number;
    product: {
      id: string;
      name: string;
      type: "LITER" | "BOTOL";
      imageUrl: string | null;
      sellPrice: number;
      sellUnitMl: number;
    };
  }>;
}

export default function AdminBranchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<"detail" | "products">("detail");
  const [branch, setBranch] = useState<BranchDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productQuery, setProductQuery] = useState("");

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/branches/${id}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setBranch(data.branch);
        setName(data.branch.name);
        setAddress(data.branch.address);
        setImageUrl(data.branch.imageUrl);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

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
        err instanceof Error ? err.message : "Gagal mengunggah foto"
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving || name.trim().length < 2 || address.trim().length < 5) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/branches/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim(),
          imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui cabang");
      await loadDetail();
      await showSuccessAlert("Berhasil!", "Informasi cabang berhasil diperbarui.");
    } catch (err) {
      await showErrorAlert(
        "Gagal!",
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-6 text-sm text-[#5B6676]">Memuat detail cabang...</div>;
  }

  if (!branch) {
    return (
      <EmptyState
        mode="database-empty"
        title="Cabang tidak ditemukan"
        description="Cabang yang diminta tidak tersedia."
      />
    );
  }

  const filteredStocks = branch.stocks.filter((s) =>
    s.product.name.toLowerCase().includes(productQuery.trim().toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/branches"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCDFE5] bg-white px-3.5 text-sm font-medium text-[#414D5D] hover:bg-[#F9FAFB]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali</span>
          </Link>
          <div>
            <p className="text-xs text-[#5B6676]">Cabang &gt; {branch.name}</p>
            <h2 className="font-display text-lg font-bold text-[#192434]">{branch.name}</h2>
          </div>
        </div>

        <Link
          href={`/admin/restock/branch?branchId=${branch.id}`}
          className="inline-flex min-h-[44px] items-center rounded-lg bg-[#18469E] px-4 text-sm font-semibold text-white hover:bg-[#12367C]"
        >
          Restok Cabang Ini
        </Link>
      </div>

      {/* 2 Tabs: Detail Cabang & Daftar Produk */}
      <div className="flex border-b border-[#DCDFE5]">
        <button
          type="button"
          onClick={() => setTab("detail")}
          className={`min-h-[44px] border-b-2 px-6 text-sm font-semibold transition ${
            tab === "detail"
              ? "border-[#18469E] text-[#18469E]"
              : "border-transparent text-[#5B6676] hover:text-[#192434]"
          }`}
        >
          Detail Cabang
        </button>
        <button
          type="button"
          onClick={() => setTab("products")}
          className={`min-h-[44px] border-b-2 px-6 text-sm font-semibold transition ${
            tab === "products"
              ? "border-[#18469E] text-[#18469E]"
              : "border-transparent text-[#5B6676] hover:text-[#192434]"
          }`}
        >
          Daftar Produk ({branch.stocks.length})
        </button>
      </div>

      {tab === "detail" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-[#DCDFE5] bg-white p-6 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-[#192434]">
              Informasi Cabang
            </h3>

            <div className="flex items-center gap-4">
              <div className="h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-[#DCDFE5] bg-[#F9FAFB]">
                {imageUrl ? (
                  <img src={imageUrl} alt={name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#76818F]">
                    <Store className="h-8 w-8" />
                  </div>
                )}
              </div>
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#18469E] px-4 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploading ? "Mengunggah..." : "Ubah Foto Cabang"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                Nama Cabang <span className="text-[#EA1C24]">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                Alamat / Lokasi <span className="text-[#EA1C24]">*</span>
              </label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-[#A9B1BC] p-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || name.trim().length < 2 || address.trim().length < 5}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 text-sm font-semibold text-white hover:bg-[#12367C] disabled:bg-[#C4CAD4]"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-[#DCDFE5] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#DCDFE5] pb-3">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#192434]">
                <Users className="h-4 w-4 text-[#18469E]" />
                <span>Karyawan Bertugas ({branch.staff.length})</span>
              </h3>
              <Link
                href="/admin/employees"
                className="text-xs font-semibold text-[#18469E] hover:underline"
              >
                Kelola Karyawan
              </Link>
            </div>

            <div className="mt-3 divide-y divide-[#DCDFE5]">
              {branch.staff.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#5B6676]">
                  Belum ada kasir yang ditugaskan ke cabang ini.
                </p>
              ) : (
                branch.staff.map((s) => (
                  <div key={s.user.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-semibold text-[#192434]">{s.user.name}</p>
                      <p className="text-xs text-[#5B6676]">{s.user.email}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#DCDFE5] bg-white p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#76818F]" />
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Cari produk di cabang ini..."
                className="h-11 w-full rounded-lg border border-[#DCDFE5] pr-3.5 pl-10 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
              />
            </div>
          </div>

          {filteredStocks.length === 0 ? (
            <EmptyState
              mode={branch.stocks.length === 0 ? "database-empty" : "search-empty"}
              onResetFilter={() => setProductQuery("")}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredStocks.map((s) => {
                const isLow = s.totalStock <= s.minStock;
                return (
                  <div
                    key={s.id}
                    className={`rounded-xl border border-[#DCDFE5] bg-white p-3 ${
                      s.totalStock <= 0 ? "opacity-60" : ""
                    }`}
                  >
                    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#F9FAFB]">
                      {s.product.imageUrl ? (
                        <img
                          src={s.product.imageUrl}
                          alt={s.product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#76818F]">
                          <Package className="h-8 w-8" />
                        </div>
                      )}

                      {s.totalStock <= 0 ? (
                        <span className="absolute top-2 left-2 rounded-full bg-[#FEECEE] px-2.5 py-0.5 text-xs font-semibold text-[#D91B23]">
                          Habis
                        </span>
                      ) : isLow ? (
                        <span className="absolute top-2 left-2 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#B45309]">
                          Menipis
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 space-y-1">
                      <h4 className="truncate font-display text-sm font-semibold text-[#192434]">
                        {s.product.name}
                      </h4>
                      <p className="font-mono text-sm font-bold tabular-nums text-[#192434]">
                        {formatRupiah(s.product.sellPrice)}
                      </p>
                      <p className="text-xs text-[#5B6676] tabular-nums">
                        Tersedia {formatUnitStock(s.totalStock, s.product.type)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
