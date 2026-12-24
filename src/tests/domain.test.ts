import { describe, expect, it } from "vitest";
import {
  computeLiterTotalMl,
  deductLiterStock,
  formatCashierDisplayName,
  formatOrderCode,
  summarizeBranchNames,
  validateWarehouseDeduction,
} from "@/lib/domain";

describe("domain calculations", () => {
  it("computes LITER stock total accurately from containers + manual ml", () => {
    expect(
      computeLiterTotalMl({ qty100ml: 3, qty200ml: 2, qty250ml: 4, manualMl: 150 })
    ).toBe(300 + 400 + 1000 + 150);
  });

  it("deducts LITER stock from manual ml first and opens containers cleanly", () => {
    const result = deductLiterStock(
      { qty100ml: 2, qty200ml: 1, qty250ml: 0, manualMl: 50, totalStock: 450 },
      200
    );
    expect(result.totalStock).toBe(250);
    expect(result.qty100ml).toBe(0);
    expect(result.qty200ml).toBe(1);
    expect(result.manualMl).toBe(50);
  });

  it("prevents warehouse overstock when transferring to a branch", () => {
    const bad = validateWarehouseDeduction(
      { qty100ml: 5, qty200ml: 2, qty250ml: 0, manualMl: 100, totalStock: 1000 },
      { qty100ml: 0, qty200ml: 0, qty250ml: 0, manualMl: 1500, deltaTotal: 1500 },
      "LITER"
    );
    expect(bad.ok).toBe(false);

    const good = validateWarehouseDeduction(
      { qty100ml: 5, qty200ml: 2, qty250ml: 0, manualMl: 100, totalStock: 1000 },
      { qty100ml: 2, qty200ml: 1, qty250ml: 0, manualMl: 0, deltaTotal: 400 },
      "LITER"
    );
    expect(good.ok).toBe(true);
    if (good.ok) {
      expect(good.next.totalStock).toBe(600);
      expect(good.next.qty100ml).toBe(3);
      expect(good.next.qty200ml).toBe(1);
    }
  });

  it("formats order ID KUDDMMYYNNJJ with Jakarta timezone and zero padding", () => {
    const date = new Date("2026-12-24T05:00:00Z"); // 24-12-26 12:00 WIB
    expect(formatOrderCode(date, 1, 4)).toBe("KU2412260104");
    expect(formatOrderCode(date, 12, 15)).toBe("KU2412261215");
  });

  it("formats cashier display name with ADMIN prefix only for ADMIN role", () => {
    expect(formatCashierDisplayName("Alfin", "ADMIN")).toBe("ADMIN Alfin");
    expect(formatCashierDisplayName("Frisda Dita Isnaini", "KARYAWAN")).toBe("Frisda Dita Isnaini");
  });

  it("summarizes assigned branches including Semua Cabang detection", () => {
    const all = summarizeBranchNames(
      [{ name: "A" }, { name: "B" }, { name: "C" }, { name: "D" }],
      4
    );
    expect(all.isAll).toBe(true);
    expect(all.label).toBe("Semua Cabang");

    const multi = summarizeBranchNames([{ name: "Uchi Banjarnegara" }, { name: "Uchi Mandiraja" }, { name: "Surabaya Wangi" }], 4);
    expect(multi.isAll).toBe(false);
    expect(multi.label).toBe("Uchi Banjarnegara, Uchi Mandiraja..");
  });
});
