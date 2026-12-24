"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, HelpCircle, Loader2, Store, AlertCircle } from "lucide-react";
import { showConfirmAlert, showErrorAlert, showSuccessAlert } from "@/lib/client/swal";

interface BranchOption {
  id: string;
  name: string;
  address: string;
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touchedEmail, setTouchedEmail] = useState(false);
  const [touchedPass, setTouchedPass] = useState(false);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [branchOptions, setBranchOptions] = useState<BranchOption[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [selectingBranch, setSelectingBranch] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);

  const trimmedEmail = email.trim();
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
  const emailError =
    touchedEmail && trimmedEmail.length === 0
      ? "Email wajib diisi."
      : touchedEmail && !isEmailValid
        ? "Format email tidak valid."
        : "";
  const passError =
    touchedPass && password.length === 0 ? "Kata sandi wajib diisi." : "";

  const canSubmit = isEmailValid && password.length > 0 && !submitting;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setTouchedEmail(true);
    setTouchedPass(true);
    if (!canSubmit) return;

    setSubmitting(true);
    setServerError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Email atau kata sandi salah");
        return;
      }

      if (data.requiresBranchSelection) {
        setBranchOptions(data.branches);
        setSelectedBranchId(data.branches[0]?.id ?? "");
        setBranchModalOpen(true);
        return;
      }

      await showSuccessAlert("Berhasil Masuk!", `Selamat datang, ${data.user.name}.`);
      router.push(data.redirectTo || "/pos");
      router.refresh();
    } catch {
      setServerError("Tidak dapat terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmBranch() {
    if (!selectedBranchId || selectingBranch) return;
    const chosen = branchOptions.find((b) => b.id === selectedBranchId);
    const confirmed = await showConfirmAlert({
      title: `Masuk ke ${chosen?.name ?? "Cabang"}?`,
      text: "Anda akan beroperasi di kasir cabang ini.",
      confirmText: "Ya, Masuk Cabang",
    });
    if (!confirmed) return;

    setSelectingBranch(true);
    try {
      const res = await fetch("/api/auth/select-branch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ branchId: selectedBranchId }),
      });
      const data = await res.json();
      if (!res.ok) {
        await showErrorAlert("Gagal!", data.error || "Gagal memilih cabang");
        return;
      }
      setBranchModalOpen(false);
      await showSuccessAlert("Berhasil Masuk!", `Cabang aktif: ${chosen?.name}`);
      router.push(data.redirectTo || "/pos");
      router.refresh();
    } finally {
      setSelectingBranch(false);
    }
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-white lg:grid-cols-2">
      {/* Left Hero Panel (Gradasi Resmi Login per DESIGN.md) */}
      <div
        className="flex flex-col justify-between px-8 py-10 text-[#192434] lg:px-14 lg:py-12"
        style={{
          background: "linear-gradient(155deg, #AFC7FA 0%, #3062D4 100%)",
        }}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            <img
              src="/images/logo.png"
              alt="UCHI Perfume"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="font-display text-2xl font-bold tracking-tight text-white">
            UCHI PERFUME
          </span>
        </div>

        <div className="my-8 flex flex-col items-center text-center">
          <img
            src="/images/login-hero.png"
            alt="Ilustrasi operasional UCHI Perfume"
            className="max-h-[340px] w-auto object-contain drop-shadow-md"
          />
          <h2 className="mt-6 max-w-md font-display text-xl font-bold leading-snug text-white sm:text-2xl">
            Tetap pantau dan catat penjualan melalui UCHI Parfume Website
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#E6EFFE]">
            Sistem terintegrasi untuk kasir cabang, stok gudang pusat liter & botol, dan pelaporan omzet real-time.
          </p>
        </div>

        <p className="text-xs text-[#E6EFFE]/90">
          UCHI Parfume POS &amp; Inventory Management
        </p>
      </div>

      {/* Right Auth Column */}
      <div className="flex items-center justify-center bg-[#F9FAFB] px-6 py-12 sm:px-12">
        <div className="w-full max-w-md rounded-2xl border border-[#DCDFE5] bg-white p-7 shadow-sm sm:p-9">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#192434]">Masuk</h1>
            <p className="mt-1 text-sm text-[#5B6676]">
              Masukkan email dan kata sandi akun Anda untuk mulai bekerja.
            </p>
          </div>

          {serverError ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#EA1C24]/30 bg-[#FEECEE] px-3.5 py-3 text-sm text-[#D91B23]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <form onSubmit={handleLogin} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-semibold text-[#192434]"
              >
                Email <span className="text-[#EA1C24]">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (serverError) setServerError("");
                }}
                onBlur={() => setTouchedEmail(true)}
                placeholder="nama@uchiparfume.id"
                className={`h-11 w-full rounded-lg border px-3.5 text-sm text-[#192434] focus:outline-none ${
                  emailError
                    ? "border-[#EA1C24] focus:border-2 focus:border-[#EA1C24]"
                    : "border-[#A9B1BC] focus:border-2 focus:border-[#18469E]"
                }`}
              />
              <div className="min-h-[20px] pt-1">
                {emailError ? (
                  <p className="text-xs text-[#EA1C24]">{emailError}</p>
                ) : null}
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-semibold text-[#192434]"
              >
                Kata Sandi <span className="text-[#EA1C24]">*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (serverError) setServerError("");
                  }}
                  onBlur={() => setTouchedPass(true)}
                  placeholder="Masukkan kata sandi"
                  className={`h-11 w-full rounded-lg border pr-11 pl-3.5 text-sm text-[#192434] focus:outline-none ${
                    passError
                      ? "border-[#EA1C24] focus:border-2 focus:border-[#EA1C24]"
                      : "border-[#A9B1BC] focus:border-2 focus:border-[#18469E]"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#5B6676] hover:bg-[#F9FAFB] hover:text-[#192434]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="min-h-[20px] pt-1">
                {passError ? (
                  <p className="text-xs text-[#EA1C24]">{passError}</p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#414D5D]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#A9B1BC] accent-[#18469E]"
                />
                <span>Ingat saya</span>
              </label>

              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-sm font-medium text-[#18469E] hover:underline"
              >
                Lupa Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="mt-2 flex h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-[#18469E] text-sm font-semibold text-white transition hover:bg-[#12367C] disabled:cursor-not-allowed disabled:bg-[#C4CAD4]"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{submitting ? "Memproses..." : "Masuk"}</span>
            </button>
          </form>

          {/* Compact demo credential helper for fast QA */}
          <div className="mt-6 rounded-xl border border-[#DCDFE5] bg-[#F9FAFB] p-3.5 text-xs text-[#5B6676]">
            <p className="font-semibold text-[#192434]">Akses Cepat Demo:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("admin@uchiparfume.id");
                  setPassword("Admin123!");
                }}
                className="rounded-md border border-[#DCDFE5] bg-white px-2.5 py-1.5 font-medium text-[#18469E] hover:bg-[#E6EFFE]"
              >
                Admin Pusat
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("frisda@uchiparfume.id");
                  setPassword("Kasir123!");
                }}
                className="rounded-md border border-[#DCDFE5] bg-white px-2.5 py-1.5 font-medium text-[#18469E] hover:bg-[#E6EFFE]"
              >
                Kasir (2 Cabang)
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("juan@uchiparfume.id");
                  setPassword("Kasir123!");
                }}
                className="rounded-md border border-[#DCDFE5] bg-white px-2.5 py-1.5 font-medium text-[#18469E] hover:bg-[#E6EFFE]"
              >
                Kasir (1 Cabang)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Branch Selection Modal */}
      {branchModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6EFFE] text-[#18469E]">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#192434]">
                  Pilih Cabang Bertugas
                </h2>
                <p className="text-xs text-[#5B6676]">
                  Akun Anda ditugaskan di lebih dari 1 cabang.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                Cabang <span className="text-[#EA1C24]">*</span>
              </label>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
              >
                {branchOptions.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.address}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setBranchModalOpen(false)}
                className="min-h-[44px] rounded-lg border border-[#DCDFE5] bg-white px-5 text-sm font-medium text-[#414D5D] hover:bg-[#F9FAFB]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBranch}
                disabled={!selectedBranchId || selectingBranch}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 text-sm font-medium text-white hover:bg-[#12367C]"
              >
                {selectingBranch ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Lanjutkan</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Forgot Password Modal (DEC-09) */}
      {forgotOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6EFFE] text-[#18469E]">
                <HelpCircle className="h-5 w-5" />
              </div>
              <h2 className="font-display text-lg font-bold text-[#192434]">
                Bantuan Lupa Kata Sandi
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#414D5D]">
              Untuk keamanan akun cabang, silakan hubungi{" "}
              <strong className="text-[#192434]">Admin Pusat UCHI Parfume</strong> agar kata
              sandi akun Anda dapat di-reset melalui menu{" "}
              <span className="font-medium text-[#18469E]">Karyawan &rarr; Ubah Data</span>.
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="min-h-[44px] rounded-lg bg-[#18469E] px-5 text-sm font-medium text-white hover:bg-[#12367C]"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
