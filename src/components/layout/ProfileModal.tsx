"use client";

import React, { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, Upload, X } from "lucide-react";
import { showErrorAlert, showSuccessAlert } from "@/lib/client/swal";

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "KARYAWAN";
    avatarUrl: string | null;
  };
  onUpdated: (user: {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "KARYAWAN";
    avatarUrl: string | null;
  }) => void;
}

export function ProfileModal({ open, onClose, user, onUpdated }: ProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(user.name);
      setEmail(user.email);
      setAvatarUrl(user.avatarUrl);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const emailInvalid = email.trim().length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordMismatch = newPassword.length > 0 && newPassword !== confirmPassword;
  const passwordTooShort = newPassword.length > 0 && newPassword.length < 6;
  const missingOldPassword = newPassword.length > 0 && currentPassword.length === 0;

  const isValid =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    !emailInvalid &&
    !passwordMismatch &&
    !passwordTooShort &&
    !missingOldPassword;

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload gagal");
      setAvatarUrl(data.url);
    } catch (err) {
      await showErrorAlert(
        "Upload Gagal!",
        err instanceof Error ? err.message : "Gagal mengunggah foto"
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || saving) return;

    setSaving(true);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          avatarUrl,
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan profil");
      onUpdated(data.user);
      onClose();
      await showSuccessAlert("Berhasil!", "Profil akun Anda berhasil diperbarui.");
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-[#DCDFE5] pb-4">
          <div>
            <h2 id="edit-profile-title" className="font-display text-lg font-bold text-[#192434]">
              Edit Profil Mandiri
            </h2>
            <p className="mt-0.5 text-sm text-[#5B6676]">
              Perbarui nama, email, foto, atau kata sandi akun Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal profil"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB] hover:text-[#192434]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#DCDFE5] bg-[#E6EFFE] font-display text-lg font-bold text-[#18469E]">
              {avatarUrl ? (
                <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
              ) : (
                name
                  .split(" ")
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()
              )}
            </div>
            <div>
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#18469E] bg-white px-4 py-2 text-sm font-medium text-[#18469E] transition hover:bg-[#E6EFFE]">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploading ? "Mengunggah..." : "Ubah Foto Profil"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <p className="mt-1 text-xs text-[#5B6676]">Format JPG, PNG, atau WEBP maks. 5 MB</p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
              Nama Lengkap <span className="text-[#EA1C24]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
            />
            {name.trim().length < 2 ? (
              <p className="mt-1 text-xs text-[#EA1C24]">Nama minimal 2 karakter.</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
              Email <span className="text-[#EA1C24]">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
            />
            {emailInvalid ? (
              <p className="mt-1 text-xs text-[#EA1C24]">Format email tidak valid.</p>
            ) : null}
          </div>

          <div className="rounded-xl border border-[#DCDFE5] bg-[#F9FAFB] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#5B6676]">
                Ganti Kata Sandi (Opsional)
              </span>
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#18469E]"
              >
                {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPass ? "Sembunyikan" : "Tampilkan"}
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#414D5D]">
                Kata Sandi Lama
              </label>
              <input
                type={showPass ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Isi jika ingin mengubah kata sandi"
                className="h-10 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
              />
              {missingOldPassword ? (
                <p className="mt-1 text-xs text-[#EA1C24]">Kata sandi lama wajib diisi.</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#414D5D]">
                  Kata Sandi Baru
                </label>
                <input
                  type={showPass ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 karakter"
                  className="h-10 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
                />
                {passwordTooShort ? (
                  <p className="mt-1 text-xs text-[#EA1C24]">Minimal 6 karakter.</p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#414D5D]">
                  Konfirmasi Sandi Baru
                </label>
                <input
                  type={showPass ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi sandi baru"
                  className="h-10 w-full rounded-lg border border-[#A9B1BC] bg-white px-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
                />
                {passwordMismatch ? (
                  <p className="mt-1 text-xs text-[#EA1C24]">Konfirmasi tidak cocok.</p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg bg-[#EA1C24] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#D91B23]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isValid || saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
