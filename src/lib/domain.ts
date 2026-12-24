import type { ProductType, UserRole } from "@prisma/client";

export interface LiterStockBreakdown {
  qty100ml: number;
  qty200ml: number;
  qty250ml: number;
  manualMl: number;
}

export function computeLiterTotalMl(input: LiterStockBreakdown): number {
  return (
    Math.max(0, Math.trunc(input.qty100ml)) * 100 +
    Math.max(0, Math.trunc(input.qty200ml)) * 200 +
    Math.max(0, Math.trunc(input.qty250ml)) * 250 +
    Math.max(0, Math.trunc(input.manualMl))
  );
}

/**
 * Deducts `deductMl` from a LITER stock breakdown, consuming `manualMl` first,
 * then opening 100ml -> 200ml -> 250ml containers as needed and placing remainder in `manualMl`.
 */
export function deductLiterStock(
  current: LiterStockBreakdown & { totalStock: number },
  deductMl: number
): LiterStockBreakdown & { totalStock: number } {
  if (deductMl <= 0) return { ...current };
  if (current.totalStock < deductMl) {
    throw new Error(
      `Stok tidak mencukupi (tersedia ${current.totalStock} ml, dibutuhkan ${deductMl} ml)`
    );
  }

  let manual = Math.max(0, current.manualMl);
  let q100 = Math.max(0, current.qty100ml);
  let q200 = Math.max(0, current.qty200ml);
  let q250 = Math.max(0, current.qty250ml);

  let remaining = deductMl;

  const fromManual = Math.min(manual, remaining);
  manual -= fromManual;
  remaining -= fromManual;

  const openContainer = (count: number, size: number) => {
    while (remaining > 0 && count > 0) {
      count -= 1;
      if (size >= remaining) {
        manual += size - remaining;
        remaining = 0;
      } else {
        remaining -= size;
      }
    }
    return count;
  };

  q100 = openContainer(q100, 100);
  q200 = openContainer(q200, 200);
  q250 = openContainer(q250, 250);

  const nextTotal = current.totalStock - deductMl;

  return {
    qty100ml: q100,
    qty200ml: q200,
    qty250ml: q250,
    manualMl: nextTotal - (q100 * 100 + q200 * 200 + q250 * 250),
    totalStock: nextTotal,
  };
}

/**
 * Transfers container quantities + manual ml from warehouse to branch.
 * Rejects if total or any specific container size would go negative (unless manual fallback is disabled).
 */
export function validateWarehouseDeduction(
  warehouse: LiterStockBreakdown & { totalStock: number },
  delta: LiterStockBreakdown & { deltaTotal: number },
  type: ProductType
): { ok: true; next: LiterStockBreakdown & { totalStock: number } } | { ok: false; message: string } {
  if (delta.deltaTotal <= 0) {
    return { ok: false, message: "Jumlah restok harus lebih dari 0" };
  }

  if (warehouse.totalStock < delta.deltaTotal) {
    const unit = type === "LITER" ? "ml" : "botol";
    return {
      ok: false,
      message: `Stok gudang tersisa ${formatNumber(warehouse.totalStock)} ${unit}, tidak cukup untuk mengirim ${formatNumber(delta.deltaTotal)} ${unit}`,
    };
  }

  if (type === "BOTOL") {
    return {
      ok: true,
      next: {
        qty100ml: 0,
        qty200ml: 0,
        qty250ml: 0,
        manualMl: 0,
        totalStock: warehouse.totalStock - delta.deltaTotal,
      },
    };
  }

  // Prefer exact container deductions if available, otherwise fall back to bulk liter deduction
  const hasAllExactContainers =
    warehouse.qty100ml >= delta.qty100ml &&
    warehouse.qty200ml >= delta.qty200ml &&
    warehouse.qty250ml >= delta.qty250ml &&
    warehouse.manualMl >= delta.manualMl;

  if (hasAllExactContainers) {
    const nextBreakdown = {
      qty100ml: warehouse.qty100ml - delta.qty100ml,
      qty200ml: warehouse.qty200ml - delta.qty200ml,
      qty250ml: warehouse.qty250ml - delta.qty250ml,
      manualMl: warehouse.manualMl - delta.manualMl,
    };
    return {
      ok: true,
      next: {
        ...nextBreakdown,
        totalStock: computeLiterTotalMl(nextBreakdown),
      },
    };
  }

  return {
    ok: true,
    next: deductLiterStock(warehouse, delta.deltaTotal),
  };
}

export function getDateKeyDDMMYY(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).formatToParts(date);

  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const year = parts.find((p) => p.type === "year")?.value ?? "26";
  return `${day}${month}${year}`;
}

/**
 * Generates KUDDMMYYNNJJ order ID per SPEC.md & TECH_SPEC.md
 * Example: KU1409240104 (KU + DDMMYY + NN seq + JJ total items)
 */
export function formatOrderCode(date: Date, dailySequence: number, totalItems: number): string {
  const ddmmyy = getDateKeyDDMMYY(date);
  const nn = String(Math.max(1, dailySequence)).padStart(2, "0");
  const jj = String(Math.max(1, totalItems)).padStart(2, "0");
  return `KU${ddmmyy}${nn}${jj}`;
}

export function formatCashierDisplayName(name: string, role: UserRole): string {
  return role === "ADMIN" ? `ADMIN ${name}` : name;
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat("id-ID").format(val);
}

export function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

export function formatUnitStock(total: number, type: ProductType): string {
  return `${formatNumber(total)} ${type === "LITER" ? "ml" : "botol"}`;
}

export function formatDateTimeTable(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    month: "2-digit",
    day: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
  return formatted;
}

export function summarizeBranchNames(
  branches: Array<{ name: string }>,
  totalBranchesCount: number
): { label: string; isAll: boolean; fullList: string[] } {
  const fullList = branches.map((b) => b.name);
  if (totalBranchesCount > 0 && branches.length >= totalBranchesCount) {
    return { label: "Semua Cabang", isAll: true, fullList };
  }
  if (branches.length === 0) {
    return { label: "Belum ada cabang", isAll: false, fullList: [] };
  }
  if (branches.length === 1) {
    return { label: branches[0].name, isAll: false, fullList };
  }
  return {
    label: `${branches[0].name}, ${branches[1].name}${branches.length > 2 ? ".." : ""}`,
    isAll: false,
    fullList,
  };
}
