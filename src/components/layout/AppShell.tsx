"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  ShoppingCart,
  Store,
  UserCog,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { formatDateTimeTable, formatUnitStock } from "@/lib/domain";
import { showConfirmAlert, showErrorAlert, showSuccessAlert } from "@/lib/client/swal";
import { ProfileModal } from "./ProfileModal";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "KARYAWAN";
  avatarUrl: string | null;
}

export interface ShellBranch {
  id: string;
  name: string;
  address: string;
}

interface AlertPreviewItem {
  id: string;
  locationType: "WAREHOUSE" | "BRANCH";
  currentStockSnapshot: number;
  minStockThreshold: number;
  triggeredAt: string;
  product: { id: string; name: string; type: "LITER" | "BOTOL" };
  branch: { id: string; name: string } | null;
}

interface AppShellProps {
  title?: string;
  initialUser: ShellUser;
  branches: ShellBranch[];
  initialActiveBranchId: string | null;
  children: React.ReactNode;
}

function resolvePageTitle(pathname: string, fallback?: string): string {
  if (fallback) return fallback;
  if (pathname.startsWith("/admin/dashboard")) return "Dashboard";
  if (pathname.startsWith("/admin/pos") || pathname.startsWith("/pos")) return "Point of Sale";
  if (pathname.startsWith("/admin/warehouse")) return "Gudang";
  if (pathname.startsWith("/admin/restock/warehouse")) return "Restok Gudang";
  if (pathname.startsWith("/admin/restock/branch")) return "Restok Cabang";
  if (pathname.startsWith("/admin/branches/")) return "Detail Cabang";
  if (pathname.startsWith("/admin/branches")) return "Cabang";
  if (pathname.startsWith("/admin/employees")) return "Karyawan";
  if (pathname.startsWith("/admin/history/restock")) return "Riwayat Restok";
  if (pathname.startsWith("/admin/history/sales") || pathname.startsWith("/history/sales"))
    return "Riwayat Penjualan";
  if (pathname.startsWith("/admin/notifications")) return "Notifikasi";
  return "UCHI Parfume";
}

export function AppShell({
  title,
  initialUser,
  branches,
  initialActiveBranchId,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<ShellUser>(initialUser);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(initialActiveBranchId);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [restockMenuOpen, setRestockMenuOpen] = useState(
    pathname.startsWith("/admin/restock")
  );
  const [historyMenuOpen, setHistoryMenuOpen] = useState(
    pathname.startsWith("/admin/history")
  );

  const [bellOpen, setBellOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [selectedBranchInput, setSelectedBranchInput] = useState(
    initialActiveBranchId ?? branches[0]?.id ?? ""
  );

  const [activeAlertsCount, setActiveAlertsCount] = useState(0);
  const [recentAlerts, setRecentAlerts] = useState<AlertPreviewItem[]>([]);

  const isAdmin = user.role === "ADMIN";
  const activeBranch = branches.find((b) => b.id === activeBranchId) ?? null;

  async function refreshAlerts() {
    try {
      const res = await fetch("/api/admin/notifications/unread-count", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setActiveAlertsCount(data.activeCount ?? 0);
      setRecentAlerts(data.recent ?? []);
    } catch {
      // ignore transient polling errors
    }
  }

  useEffect(() => {
    refreshAlerts();
    const timer = setInterval(refreshAlerts, 30000);
    const onCustomRefresh = () => refreshAlerts();
    window.addEventListener("uchi:refresh-alerts", onCustomRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("uchi:refresh-alerts", onCustomRefresh);
    };
  }, []);

  async function handleMarkAllRead() {
    if (!isAdmin) return;
    await fetch("/api/admin/notifications", { method: "PATCH" });
    await refreshAlerts();
  }

  async function handleLogout() {
    const confirmed = await showConfirmAlert({
      title: "Keluar dari Akun?",
      text: "Sesi Anda akan diakhiri dan perlu masuk kembali untuk mengakses aplikasi.",
      confirmText: "Keluar",
      destructive: true,
    });
    if (!confirmed) return;

    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleSwitchBranch() {
    if (!selectedBranchInput) return;
    const target = branches.find((b) => b.id === selectedBranchInput);
    const ok = await showConfirmAlert({
      title: `Pindah ke ${target?.name ?? "Cabang"}?`,
      text: "Data POS dan riwayat kasir akan beralih ke cabang ini.",
      confirmText: "Ya, Pindah",
    });
    if (!ok) return;

    const res = await fetch("/api/auth/select-branch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ branchId: selectedBranchInput }),
    });
    if (!res.ok) {
      const data = await res.json();
      await showErrorAlert("Gagal!", data.error ?? "Gagal berpindah cabang");
      return;
    }

    setActiveBranchId(selectedBranchInput);
    setBranchModalOpen(false);
    await showSuccessAlert("Berhasil!", `Cabang aktif: ${target?.name}`);
    router.refresh();
    window.location.reload();
  }

  const navItemClass = (active: boolean) =>
    `group flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
      active
        ? "border-l-[3px] border-[#18469E] bg-[#E6EFFE] text-[#18469E]"
        : "text-[#5B6676] hover:bg-[#F9FAFB] hover:text-[#192434]"
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="overflow-y-auto px-3 pt-7 pb-4">
        <Link
          href={isAdmin ? "/admin/dashboard" : "/pos"}
          className={`mb-7 flex items-center gap-3 px-2 ${collapsed ? "justify-center" : ""}`}
        >
          <img
            src="/images/logo.png"
            alt="UCHI Perfume"
            className="h-9 w-9 shrink-0 rounded-lg object-contain"
          />
          {!collapsed ? (
            <span className="font-display text-lg font-bold tracking-tight text-[#192434]">
              UCHI PERFUME
            </span>
          ) : null}
        </Link>

        <nav aria-label="Menu Utama" className="space-y-1.5">
          {isAdmin ? (
            <>
              <Link
                href="/admin/dashboard"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(pathname === "/admin/dashboard")}
              >
                <LayoutDashboard className="h-5 w-5 shrink-0" />
                {!collapsed ? <span>Dashboard</span> : null}
              </Link>

              <Link
                href="/admin/pos"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(pathname === "/admin/pos")}
              >
                <ShoppingCart className="h-5 w-5 shrink-0" />
                {!collapsed ? <span>Point of Sale</span> : null}
              </Link>

              <Link
                href="/admin/warehouse"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(pathname.startsWith("/admin/warehouse"))}
              >
                <Warehouse className="h-5 w-5 shrink-0" />
                {!collapsed ? <span>Gudang</span> : null}
              </Link>

              {/* Expandable Restok */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (collapsed) {
                      router.push("/admin/restock/warehouse");
                    } else {
                      setRestockMenuOpen((v) => !v);
                    }
                  }}
                  className={`w-full justify-between ${navItemClass(
                    pathname.startsWith("/admin/restock")
                  )}`}
                >
                  <span className="flex items-center gap-3">
                    <Package className="h-5 w-5 shrink-0" />
                    {!collapsed ? <span>Restok</span> : null}
                  </span>
                  {!collapsed ? (
                    restockMenuOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    )
                  ) : null}
                </button>
                {!collapsed && restockMenuOpen ? (
                  <div className="mt-1 ml-7 space-y-1 border-l border-[#DCDFE5] pl-3">
                    <Link
                      href="/admin/restock/warehouse"
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-md px-3 py-2 text-sm transition ${
                        pathname === "/admin/restock/warehouse"
                          ? "bg-[#E6EFFE] font-semibold text-[#18469E]"
                          : "text-[#5B6676] hover:text-[#192434]"
                      }`}
                    >
                      Restok Gudang
                    </Link>
                    <Link
                      href="/admin/restock/branch"
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-md px-3 py-2 text-sm transition ${
                        pathname === "/admin/restock/branch"
                          ? "bg-[#E6EFFE] font-semibold text-[#18469E]"
                          : "text-[#5B6676] hover:text-[#192434]"
                      }`}
                    >
                      Restok Cabang
                    </Link>
                  </div>
                ) : null}
              </div>

              <Link
                href="/admin/branches"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(pathname.startsWith("/admin/branches"))}
              >
                <Store className="h-5 w-5 shrink-0" />
                {!collapsed ? <span>Cabang</span> : null}
              </Link>

              <Link
                href="/admin/employees"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(pathname.startsWith("/admin/employees"))}
              >
                <Users className="h-5 w-5 shrink-0" />
                {!collapsed ? <span>Karyawan</span> : null}
              </Link>

              {/* Expandable Riwayat */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    if (collapsed) {
                      router.push("/admin/history/sales");
                    } else {
                      setHistoryMenuOpen((v) => !v);
                    }
                  }}
                  className={`w-full justify-between ${navItemClass(
                    pathname.startsWith("/admin/history")
                  )}`}
                >
                  <span className="flex items-center gap-3">
                    <History className="h-5 w-5 shrink-0" />
                    {!collapsed ? <span>Riwayat</span> : null}
                  </span>
                  {!collapsed ? (
                    historyMenuOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    )
                  ) : null}
                </button>
                {!collapsed && historyMenuOpen ? (
                  <div className="mt-1 ml-7 space-y-1 border-l border-[#DCDFE5] pl-3">
                    <Link
                      href="/admin/history/restock"
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-md px-3 py-2 text-sm transition ${
                        pathname === "/admin/history/restock"
                          ? "bg-[#E6EFFE] font-semibold text-[#18469E]"
                          : "text-[#5B6676] hover:text-[#192434]"
                      }`}
                    >
                      Riwayat Restok
                    </Link>
                    <Link
                      href="/admin/history/sales"
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-md px-3 py-2 text-sm transition ${
                        pathname === "/admin/history/sales"
                          ? "bg-[#E6EFFE] font-semibold text-[#18469E]"
                          : "text-[#5B6676] hover:text-[#192434]"
                      }`}
                    >
                      Riwayat Penjualan
                    </Link>
                  </div>
                ) : null}
              </div>

              <Link
                href="/admin/notifications"
                onClick={() => setMobileOpen(false)}
                className={`justify-between ${navItemClass(
                  pathname.startsWith("/admin/notifications")
                )}`}
              >
                <span className="flex items-center gap-3">
                  <Bell className="h-5 w-5 shrink-0" />
                  {!collapsed ? <span>Notifikasi</span> : null}
                </span>
                {!collapsed && activeAlertsCount > 0 ? (
                  <span className="rounded-full bg-[#FEECEE] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#D91B23]">
                    {activeAlertsCount}
                  </span>
                ) : null}
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/pos"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(pathname === "/pos")}
              >
                <ShoppingCart className="h-5 w-5 shrink-0" />
                {!collapsed ? <span>Point of Sale</span> : null}
              </Link>

              <Link
                href="/history/sales"
                onClick={() => setMobileOpen(false)}
                className={navItemClass(pathname.startsWith("/history/sales"))}
              >
                <History className="h-5 w-5 shrink-0" />
                {!collapsed ? <span>Riwayat Penjualan</span> : null}
              </Link>
            </>
          )}
        </nav>
      </div>

      <div className="border-t border-[#18469E]/25 p-3">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="hidden min-h-[46px] w-full items-center justify-center gap-2 rounded-lg text-sm font-medium text-[#18469E] transition hover:bg-[#E6EFFE] md:flex"
        >
          {collapsed ? (
            <ChevronsRight className="h-5 w-5" />
          ) : (
            <>
              <ChevronsLeft className="h-5 w-5" />
              <span>Geser</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#F9FAFB]">
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`no-print hidden shrink-0 border-r border-[#DCDFE5] bg-white transition-[width] duration-200 md:block ${
          collapsed ? "w-[72px]" : "w-[272px]"
        }`}
      >
        <div className="sticky top-0 h-dvh">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#192434]/45"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB]"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#DCDFE5] bg-white px-4 sm:px-6 lg:h-24 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka navigasi"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DCDFE5] text-[#192434] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold tracking-tight text-[#192434] sm:text-2xl">
                {resolvePageTitle(pathname, title)}
              </h1>
              {activeBranch ? (
                <p className="flex items-center gap-1.5 truncate text-xs text-[#5B6676]">
                  <Building2 className="h-3.5 w-3.5 text-[#18469E]" />
                  <span>Cabang aktif: {activeBranch.name}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setBellOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifikasi Stok"
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DCDFE5] bg-white text-[#414D5D] transition hover:bg-[#E6EFFE] hover:text-[#18469E]"
              >
                <Bell className="h-5 w-5" />
                {activeAlertsCount > 0 ? (
                  <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#D91B23] px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-white">
                    {activeAlertsCount}
                  </span>
                ) : null}
              </button>

              {bellOpen ? (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#DCDFE5] bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#DCDFE5] pb-2.5">
                    <span className="font-display text-sm font-bold text-[#192434]">
                      Notifikasi Stok ({activeAlertsCount})
                    </span>
                    {isAdmin && activeAlertsCount > 0 ? (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs font-medium text-[#18469E] hover:underline"
                      >
                        Tandai dibaca
                      </button>
                    ) : null}
                  </div>

                  <div className="mt-2.5 max-h-64 space-y-2 overflow-y-auto">
                    {recentAlerts.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#5B6676]">
                        Semua stok dalam kondisi aman.
                      </p>
                    ) : (
                      recentAlerts.map((alert) => (
                        <div
                          key={alert.id}
                          className="rounded-lg border border-[#DCDFE5] bg-[#F9FAFB] p-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[#192434]">
                              {alert.product.name}
                            </span>
                            <span className="shrink-0 rounded-full bg-[#FEECEE] px-2 py-0.5 font-semibold text-[#D91B23]">
                              Perlu Restok
                            </span>
                          </div>
                          <p className="mt-1 text-[#5B6676]">
                            {alert.locationType === "WAREHOUSE"
                              ? "Gudang Pusat"
                              : alert.branch?.name ?? "Cabang"}
                            {" · "}Sisa{" "}
                            <strong className="text-[#192434]">
                              {formatUnitStock(alert.currentStockSnapshot, alert.product.type)}
                            </strong>
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#76818F]">
                            {formatDateTimeTable(alert.triggeredAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {isAdmin ? (
                    <Link
                      href="/admin/notifications"
                      onClick={() => setBellOpen(false)}
                      className="mt-3 block w-full rounded-lg bg-[#E6EFFE] py-2 text-center text-xs font-semibold text-[#18469E] hover:bg-[#BACFFC]/60"
                    >
                      Lihat Semua Notifikasi
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Profile Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setBellOpen(false);
                }}
                className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-[#DCDFE5] bg-white px-2.5 py-1.5 transition hover:bg-[#F9FAFB]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E6EFFE] text-xs font-bold text-[#18469E]">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    user.name
                      .split(" ")
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  )}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="max-w-[140px] truncate text-sm font-semibold text-[#192434]">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-[#5B6676]">
                    {isAdmin ? "Admin Pusat" : activeBranch?.name ?? "Kasir"}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-[#5B6676]" />
              </button>

              {profileMenuOpen ? (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#DCDFE5] bg-white p-2 shadow-xl">
                  <div className="border-b border-[#DCDFE5] px-3 py-2.5">
                    <p className="text-sm font-semibold text-[#192434]">{user.name}</p>
                    <p className="truncate text-xs text-[#5B6676]">{user.email}</p>
                    {activeBranch ? (
                      <p className="mt-1 text-xs font-medium text-[#18469E]">
                        Cabang: {activeBranch.name}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setProfileModalOpen(true);
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-[#414D5D] hover:bg-[#F9FAFB] hover:text-[#192434]"
                    >
                      <UserCog className="h-4 w-4 text-[#18469E]" />
                      <span>Edit Profil Mandiri</span>
                    </button>

                    {branches.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setSelectedBranchInput(activeBranchId ?? branches[0]?.id ?? "");
                          setBranchModalOpen(true);
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-[#414D5D] hover:bg-[#F9FAFB] hover:text-[#192434]"
                      >
                        <RefreshCw className="h-4 w-4 text-[#18469E]" />
                        <span>Ganti Cabang</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleLogout();
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-[#EA1C24] hover:bg-[#FEECEE]"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <ProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        onUpdated={(next) => {
          setUser(next);
          router.refresh();
        }}
      />

      {branchModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-xl">
            <h2 className="font-display text-lg font-bold text-[#192434]">
              Pilih Cabang Aktif
            </h2>
            <p className="mt-1 text-sm text-[#5B6676]">
              Pilih cabang tempat Anda bertugas saat ini.
            </p>
            <select
              value={selectedBranchInput}
              onChange={(e) => setSelectedBranchInput(e.target.value)}
              className="mt-4 h-11 w-full rounded-lg border border-[#A9B1BC] px-3 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setBranchModalOpen(false)}
                className="min-h-[44px] rounded-lg border border-[#DCDFE5] bg-white px-5 text-sm font-medium text-[#414D5D] hover:bg-[#F9FAFB]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSwitchBranch}
                className="min-h-[44px] rounded-lg bg-[#18469E] px-5 text-sm font-medium text-white hover:bg-[#12367C]"
              >
                Pilih Cabang
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
