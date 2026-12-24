"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Loader2, MapPin, Plus, Search, Store, Upload, X } from "lucide-react";
import { formatDateTimeTable } from "@/lib/domain";
import { showErrorAlert, showSuccessAlert } from "@/lib/client/swal";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardGridSkeleton } from "@/components/ui/SkeletonRows";

interface BranchCardItem {
  id: string;
  name: string;
  address: string;
  imageUrl: string | null;
  updatedAt: string;
  _count: { staff: number; stocks: number };
}

export default function AdminBranchesPage() {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("updated_desc");
  const [branches, setBranches] = useState<BranchCardItem[]>([]);
  const [totalInDatabase, setTotalInDatabase] = useState(0);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadBranches = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q, sort });
      const res = await fetch(`/api/admin/branches?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setBranches(data.data ?? []);
        setTotalInDatabase(data.totalInDatabase ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [q, sort]);

  useEffect(() => {
    const t = setTimeout(() => loadBranches(), 150);
    return () => clearTimeout(t);
  }, [loadBranches]);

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
        err instanceof Error ? err.message : "Gagal mengunggah foto cabang"
      );
    } finally {
      setUploading(false);
    }
  }

  const isValid = name.trim().length >= 2 && address.trim().length >= 5;

  async function handleCreateBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim(),
          imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah cabang");
      setModalOpen(false);
      setName("");
      setAddress("");
      setImageUrl(null);
      await loadBranches();
      await showSuccessAlert("Berhasil!", "Cabang baru berhasil ditambahkan.");
    } catch (err) {
      await showErrorAlert(
        "Gagal!",
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCDFE5] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#76818F]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama atau lokasi cabang..."
              className="h-11 w-full rounded-lg border border-[#DCDFE5] pr-3.5 pl-10 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Urutkan cabang"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
          >
            <option value="updated_desc">Terbaru Diubah</option>
            <option value="name_asc">Nama A–Z</option>
            <option value="name_desc">Nama Z–A</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-4 text-sm font-semibold text-white transition hover:bg-[#12367C]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Cabang</span>
        </button>
      </div>

      {loading ? (
        <CardGridSkeleton count={4} />
      ) : branches.length === 0 ? (
        <EmptyState
          mode={totalInDatabase === 0 ? "database-empty" : "search-empty"}
          actionLabel="+ Tambah Cabang"
          onAction={() => setModalOpen(true)}
          onResetFilter={() => setQ("")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {branches.map((branch) => (
            <Link
              key={branch.id}
              href={`/admin/branches/${branch.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#DCDFE5] bg-white transition hover:border-[#18469E] hover:shadow-sm"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#F9FAFB]">
                {branch.imageUrl ? (
                  <img
                    src={branch.imageUrl}
                    alt={branch.name}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#76818F]">
                    <Store className="h-10 w-10" />
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#192434] group-hover:text-[#18469E]">
                    {branch.name}
                  </h3>
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-[#5B6676] line-clamp-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#18469E]" />
                    <span>{branch.address}</span>
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#DCDFE5] pt-3 text-[11px] text-[#5B6676]">
                  <span className="flex items-center gap-1 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateTimeTable(branch.updatedAt)}
                  </span>
                  <span className="font-medium text-[#18469E]">
                    {branch._count.staff} kasir · {branch._count.stocks} produk
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DCDFE5] pb-4">
              <h2 className="font-display text-lg font-bold text-[#192434]">
                Tambah Cabang Baru
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBranch} className="mt-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-[#DCDFE5] bg-[#F9FAFB]">
                  {imageUrl ? (
                    <img src={imageUrl} alt="Cabang" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#76818F]">
                      <Store className="h-7 w-7" />
                    </div>
                  )}
                </div>
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#18469E] px-4 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{uploading ? "Mengunggah..." : "Upload Foto Cabang"}</span>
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
                  placeholder="Contoh: Uchi Bandung Braga"
                  className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
                />
                {name.trim().length > 0 && name.trim().length < 2 ? (
                  <p className="mt-1 text-xs text-[#EA1C24]">Nama cabang min. 2 karakter.</p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                  Lokasi / Alamat Lengkap <span className="text-[#EA1C24]">*</span>
                </label>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Contoh: Jl. Braga No. 42, Bandung"
                  className="w-full rounded-lg border border-[#A9B1BC] p-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
                />
                {address.trim().length > 0 && address.trim().length < 5 ? (
                  <p className="mt-1 text-xs text-[#EA1C24]">Alamat min. 5 karakter.</p>
                ) : null}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] rounded-lg bg-[#EA1C24] px-5 text-sm font-medium text-white hover:bg-[#D91B23]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isValid || saving}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 text-sm font-medium text-white hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>Simpan Cabang</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
