"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { formatDateTimeTable } from "@/lib/domain";
import { showConfirmAlert, showErrorAlert, showSuccessAlert } from "@/lib/client/swal";
import { EmptyState } from "@/components/ui/EmptyState";
import { PaginationBar } from "@/components/ui/PaginationBar";
import { TableSkeleton } from "@/components/ui/SkeletonRows";
import { Tooltip } from "@/components/ui/Tooltip";

interface EmployeeRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  branches: Array<{ id: string; name: string }>;
  branchSummary: string;
  isAllBranches: boolean;
}

interface BranchOption {
  id: string;
  name: string;
}

export default function AdminEmployeesPage() {
  const [q, setQ] = useState("");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [sort, setSort] = useState("created_desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const [rows, setRows] = useState<EmployeeRow[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalInDatabase: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  // Add Employee Modal
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addAllBranches, setAddAllBranches] = useState(false);
  const [addBranchIds, setAddBranchIds] = useState<string[]>([]);
  const [addPass, setAddPass] = useState("");
  const [addConfirmPass, setAddConfirmPass] = useState("");
  const [showAddPass, setShowAddPass] = useState(false);
  const [savingAdd, setSavingAdd] = useState(false);

  // Detail / Edit Modal
  const [detailEmp, setDetailEmp] = useState<EmployeeRow | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editAllBranches, setEditAllBranches] = useState(false);
  const [editBranchIds, setEditBranchIds] = useState<string[]>([]);
  const [editPass, setEditPass] = useState("");
  const [editConfirmPass, setEditConfirmPass] = useState("");
  const [showEditPass, setShowEditPass] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q,
        branchId: branchFilter,
        sort,
        page: String(page),
        limit: String(limit),
      });
      const res = await fetch(`/api/admin/employees?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setRows(data.data ?? []);
        setBranches(data.branches ?? []);
        setMeta(data.meta);
      }
    } finally {
      setLoading(false);
    }
  }, [q, branchFilter, sort, page, limit]);

  useEffect(() => {
    const t = setTimeout(() => loadEmployees(), 150);
    return () => clearTimeout(t);
  }, [loadEmployees]);

  function openAddModal() {
    setAddName("");
    setAddEmail("");
    setAddAllBranches(false);
    setAddBranchIds(branches[0] ? [branches[0].id] : []);
    setAddPass("");
    setAddConfirmPass("");
    setShowAddPass(false);
    setAddOpen(true);
  }

  function openDetailModal(emp: EmployeeRow) {
    setDetailEmp(emp);
    setEditMode(false);
    setEditName(emp.name);
    setEditEmail(emp.email);
    setEditAllBranches(emp.isAllBranches);
    setEditBranchIds(emp.branches.map((b) => b.id));
    setEditPass("");
    setEditConfirmPass("");
    setShowEditPass(false);
  }

  const addEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addEmail.trim());
  const addValid =
    addName.trim().length >= 2 &&
    addEmailValid &&
    (addAllBranches || addBranchIds.length > 0) &&
    addPass.length >= 6 &&
    addPass === addConfirmPass;

  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!addValid || savingAdd) return;
    setSavingAdd(true);
    try {
      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addName.trim(),
          email: addEmail.trim(),
          password: addPass,
          confirmPassword: addConfirmPass,
          allBranches: addAllBranches,
          branchIds: addBranchIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah karyawan");
      setAddOpen(false);
      await loadEmployees();
      await showSuccessAlert("Berhasil!", `Karyawan ${addName.trim()} berhasil ditambahkan.`);
    } catch (err) {
      await showErrorAlert(
        "Gagal!",
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setSavingAdd(false);
    }
  }

  const editEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim());
  const editPassValid =
    editPass.length === 0 || (editPass.length >= 6 && editPass === editConfirmPass);
  const editValid =
    editName.trim().length >= 2 &&
    editEmailValid &&
    (editAllBranches || editBranchIds.length > 0) &&
    editPassValid;

  async function handleUpdateEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!detailEmp || !editValid || savingEdit) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/employees/${detailEmp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          email: editEmail.trim(),
          password: editPass,
          confirmPassword: editConfirmPass,
          allBranches: editAllBranches,
          branchIds: editBranchIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui karyawan");
      setDetailEmp(null);
      setEditMode(false);
      await loadEmployees();
      await showSuccessAlert("Berhasil!", "Data karyawan berhasil diperbarui.");
    } catch (err) {
      await showErrorAlert(
        "Gagal!",
        err instanceof Error ? err.message : "Terjadi kesalahan"
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteEmployee(emp: EmployeeRow) {
    const ok = await showConfirmAlert({
      title: `Hapus Karyawan ${emp.name}?`,
      text: "Karyawan tidak lagi dapat masuk ke sistem kasir. Riwayat penjualan lama tetap terjaga.",
      confirmText: "Ya, Hapus",
      destructive: true,
    });
    if (!ok) return;

    const res = await fetch(`/api/admin/employees/${emp.id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json();
      await showErrorAlert("Gagal!", d.error || "Gagal menghapus karyawan");
      return;
    }

    await loadEmployees();
    await showSuccessAlert("Berhasil!", `Karyawan ${emp.name} berhasil dihapus.`);
  }

  function toggleBranchSelection(
    id: string,
    selected: string[],
    setter: (next: string[]) => void
  ) {
    if (selected.includes(id)) {
      setter(selected.filter((x) => x !== id));
    } else {
      setter([...selected, id]);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCDFE5] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#76818F]" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama atau email karyawan..."
              className="h-11 w-full rounded-lg border border-[#DCDFE5] pr-3.5 pl-10 text-sm text-[#192434] focus:border-2 focus:border-[#18469E] focus:outline-none"
            />
          </div>

          <select
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter cabang karyawan"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
          >
            <option value="ALL">Cabang: Semua</option>
            <option value="FREELANCE">Semua Cabang (Freelance)</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Urutkan karyawan"
            className="h-11 rounded-lg border border-[#DCDFE5] bg-white px-3 text-sm font-medium text-[#414D5D] focus:border-[#18469E] focus:outline-none"
          >
            <option value="created_desc">Dibuat Terbaru</option>
            <option value="created_asc">Dibuat Terlama</option>
            <option value="updated_desc">Terakhir Diubah Terbaru</option>
            <option value="updated_asc">Terakhir Diubah Terlama</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-4 text-sm font-semibold text-white transition hover:bg-[#12367C]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Karyawan</span>
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          mode={meta.totalInDatabase === 0 ? "database-empty" : "search-empty"}
          actionLabel="+ Tambah Karyawan"
          onAction={openAddModal}
          onResetFilter={() => {
            setQ("");
            setBranchFilter("ALL");
            setPage(1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#DCDFE5] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="bg-[#BACFFC] text-[#192434]">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">Nama Karyawan</th>
                  <th className="px-4 py-3.5 font-semibold">Email</th>
                  <th className="px-4 py-3.5 font-semibold">Cabang</th>
                  <th className="px-4 py-3.5 font-semibold">Ditambahkan Pada</th>
                  <th className="px-4 py-3.5 font-semibold">Terakhir Diubah</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCDFE5] text-[#414D5D]">
                {rows.map((emp) => {
                  const branchListText = emp.branches.map((b) => b.name).join(", ");
                  return (
                    <tr key={emp.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3.5 font-semibold text-[#192434]">
                        {emp.name}
                      </td>
                      <td className="px-4 py-3.5 text-[#414D5D]">{emp.email}</td>
                      <td className="max-w-[230px] px-4 py-3.5">
                        {emp.isAllBranches ? (
                          <Tooltip content={branchListText}>
                            <span className="inline-flex rounded-full bg-[#E6EFFE] px-2.5 py-1 text-xs font-semibold text-[#18469E]">
                              Semua Cabang (Freelance)
                            </span>
                          </Tooltip>
                        ) : (
                          <Tooltip content={branchListText}>
                            <span className="block max-w-[210px] truncate text-[#192434]">
                              {emp.branchSummary}
                            </span>
                          </Tooltip>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#5B6676]">
                        {formatDateTimeTable(emp.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-[#5B6676]">
                        {formatDateTimeTable(emp.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDetailModal(emp)}
                            className="min-h-[36px] rounded-lg border border-[#18469E] px-3 text-xs font-semibold text-[#18469E] hover:bg-[#E6EFFE]"
                          >
                            Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEmployee(emp)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#FEECEE] px-3 text-xs font-semibold text-[#D91B23] hover:bg-[#EA1C24] hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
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

      {/* Modal Tambah Karyawan */}
      {addOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DCDFE5] pb-4">
              <h2 className="font-display text-lg font-bold text-[#192434]">
                Tambah Karyawan Baru
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                  Nama Karyawan <span className="text-[#EA1C24]">*</span>
                </label>
                <input
                  type="text"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm text-[#192434]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                  Email <span className="text-[#EA1C24]">*</span>
                </label>
                <input
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm text-[#192434]"
                />
                {addEmail.length > 0 && !addEmailValid ? (
                  <p className="mt-1 text-xs text-[#EA1C24]">Format email tidak valid.</p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                  Penugasan Cabang <span className="text-[#EA1C24]">*</span>
                </label>
                <div className="space-y-2 rounded-xl border border-[#DCDFE5] bg-[#F9FAFB] p-3">
                  <label className="flex cursor-pointer items-center gap-2 border-b border-[#DCDFE5] pb-2 text-sm font-semibold text-[#18469E]">
                    <input
                      type="checkbox"
                      checked={addAllBranches}
                      onChange={(e) => setAddAllBranches(e.target.checked)}
                      className="h-4 w-4 accent-[#18469E]"
                    />
                    <span>Semua Cabang (Freelance)</span>
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {branches.map((b) => (
                      <label
                        key={b.id}
                        className={`flex cursor-pointer items-center gap-2 text-sm text-[#192434] ${
                          addAllBranches ? "opacity-50" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={addAllBranches}
                          checked={addAllBranches || addBranchIds.includes(b.id)}
                          onChange={() =>
                            toggleBranchSelection(b.id, addBranchIds, setAddBranchIds)
                          }
                          className="h-4 w-4 accent-[#18469E]"
                        />
                        <span className="truncate">{b.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                    Kata Sandi <span className="text-[#EA1C24]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showAddPass ? "text" : "password"}
                      value={addPass}
                      onChange={(e) => setAddPass(e.target.value)}
                      className="h-11 w-full rounded-lg border border-[#A9B1BC] pr-10 pl-3 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAddPass((v) => !v)}
                      className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#5B6676]"
                    >
                      {showAddPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {addPass.length > 0 && addPass.length < 6 ? (
                    <p className="mt-1 text-xs text-[#EA1C24]">Minimal 6 karakter.</p>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                    Konfirmasi Sandi <span className="text-[#EA1C24]">*</span>
                  </label>
                  <input
                    type={showAddPass ? "text" : "password"}
                    value={addConfirmPass}
                    onChange={(e) => setAddConfirmPass(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3 text-sm"
                  />
                  {addConfirmPass.length > 0 && addConfirmPass !== addPass ? (
                    <p className="mt-1 text-xs text-[#EA1C24]">Sandi tidak cocok.</p>
                  ) : null}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="min-h-[44px] rounded-lg bg-[#EA1C24] px-5 text-sm font-medium text-white hover:bg-[#D91B23]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!addValid || savingAdd}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 text-sm font-medium text-white hover:bg-[#12367C] disabled:bg-[#C4CAD4]"
                >
                  {savingAdd ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>Tambah Karyawan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Modal Detail & Ubah Karyawan */}
      {detailEmp ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#192434]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DCDFE5] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DCDFE5] pb-4">
              <h2 className="font-display text-lg font-bold text-[#192434]">
                {editMode ? "Ubah Data Karyawan" : "Detail Karyawan"}
              </h2>
              <div className="flex items-center gap-2">
                {!editMode ? (
                  <button
                    type="button"
                    onClick={() => setEditMode(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#18469E] px-3.5 text-xs font-semibold text-white hover:bg-[#12367C]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Ubah</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setDetailEmp(null)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6676] hover:bg-[#F9FAFB]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {!editMode ? (
              <div className="mt-5 space-y-4 text-sm">
                <div>
                  <span className="text-xs font-medium text-[#5B6676]">Nama Lengkap</span>
                  <p className="mt-0.5 font-semibold text-[#192434]">{detailEmp.name}</p>
                </div>
                <div>
                  <span className="text-xs font-medium text-[#5B6676]">Email</span>
                  <p className="mt-0.5 font-medium text-[#192434]">{detailEmp.email}</p>
                </div>
                <div>
                  <span className="text-xs font-medium text-[#5B6676]">Kata Sandi</span>
                  <p className="mt-0.5 font-mono text-xs text-[#5B6676]">
                    •••••••••••• (terenkripsi — klik Ubah untuk reset sandi)
                  </p>
                </div>
                <div>
                  <span className="text-xs font-medium text-[#5B6676]">Cabang Ditugaskan</span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {detailEmp.isAllBranches ? (
                      <span className="rounded-full bg-[#E6EFFE] px-3 py-1 text-xs font-semibold text-[#18469E]">
                        Semua Cabang (Freelance)
                      </span>
                    ) : null}
                    {detailEmp.branches.map((b) => (
                      <span
                        key={b.id}
                        className="rounded-lg border border-[#DCDFE5] bg-[#F9FAFB] px-2.5 py-1 text-xs font-medium text-[#192434]"
                      >
                        {b.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdateEmployee} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                    Nama Lengkap <span className="text-[#EA1C24]">*</span>
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                    Email <span className="text-[#EA1C24]">*</span>
                  </label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#A9B1BC] px-3.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#192434]">
                    Penugasan Cabang <span className="text-[#EA1C24]">*</span>
                  </label>
                  <div className="space-y-2 rounded-xl border border-[#DCDFE5] bg-[#F9FAFB] p-3">
                    <label className="flex cursor-pointer items-center gap-2 border-b border-[#DCDFE5] pb-2 text-sm font-semibold text-[#18469E]">
                      <input
                        type="checkbox"
                        checked={editAllBranches}
                        onChange={(e) => setEditAllBranches(e.target.checked)}
                        className="h-4 w-4 accent-[#18469E]"
                      />
                      <span>Semua Cabang (Freelance)</span>
                    </label>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {branches.map((b) => (
                        <label
                          key={b.id}
                          className={`flex cursor-pointer items-center gap-2 text-sm ${
                            editAllBranches ? "opacity-50" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={editAllBranches}
                            checked={editAllBranches || editBranchIds.includes(b.id)}
                            onChange={() =>
                              toggleBranchSelection(b.id, editBranchIds, setEditBranchIds)
                            }
                            className="h-4 w-4 accent-[#18469E]"
                          />
                          <span className="truncate">{b.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#192434]">
                      Reset Kata Sandi Baru (Opsional)
                    </label>
                    <div className="relative">
                      <input
                        type={showEditPass ? "text" : "password"}
                        value={editPass}
                        onChange={(e) => setEditPass(e.target.value)}
                        placeholder="Kosongkan jika tetap"
                        className="h-10 w-full rounded-lg border border-[#A9B1BC] pr-9 pl-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPass((v) => !v)}
                        className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#5B6676]"
                      >
                        {showEditPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#192434]">
                      Konfirmasi Sandi Baru
                    </label>
                    <input
                      type={showEditPass ? "text" : "password"}
                      value={editConfirmPass}
                      onChange={(e) => setEditConfirmPass(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#A9B1BC] px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditMode(false);
                      setEditName(detailEmp.name);
                      setEditEmail(detailEmp.email);
                      setEditAllBranches(detailEmp.isAllBranches);
                      setEditBranchIds(detailEmp.branches.map((b) => b.id));
                      setEditPass("");
                      setEditConfirmPass("");
                    }}
                    className="min-h-[44px] rounded-lg bg-[#EA1C24] px-5 text-sm font-medium text-white hover:bg-[#D91B23]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={!editValid || savingEdit}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18469E] px-5 text-sm font-medium text-white hover:bg-[#12367C] disabled:bg-[#C4CAD4]"
                  >
                    {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    <span>Simpan</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
