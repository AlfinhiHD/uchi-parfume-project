import { describe, expect, it } from "vitest";
import {
  checkoutSchema,
  createEmployeeSchema,
  loginSchema,
  productSchema,
  restockBranchSchema,
  restockItemInputSchema,
} from "@/lib/validators";

describe("schema validators", () => {
  it("validates login credentials strictly", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "123" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "" }).success).toBe(false);
    expect(
      loginSchema.safeParse({ email: "admin@uchiparfume.id", password: "secret" }).success
    ).toBe(true);
  });

  it("enforces non-negative restock inputs", () => {
    expect(
      restockItemInputSchema.safeParse({
        productId: "11111111-1111-4111-8111-111111111111",
        delta100ml: -1,
      }).success
    ).toBe(false);

    expect(
      restockBranchSchema.safeParse({
        branchId: "11111111-1111-4111-8111-111111111111",
        items: [],
      }).success
    ).toBe(false);
  });

  it("validates employee branch assignment or allBranches flag", () => {
    expect(
      createEmployeeSchema.safeParse({
        name: "Budi",
        email: "budi@uchiparfume.id",
        password: "Password1",
        confirmPassword: "Password1",
        allBranches: false,
        branchIds: [],
      }).success
    ).toBe(false);

    expect(
      createEmployeeSchema.safeParse({
        name: "Budi",
        email: "budi@uchiparfume.id",
        password: "Password1",
        confirmPassword: "Password1",
        allBranches: true,
        branchIds: [],
      }).success
    ).toBe(true);
  });

  it("validates LITER vs BOTOL product creation", () => {
    expect(
      productSchema.safeParse({
        name: "Black Flower",
        type: "LITER",
        sellPrice: 25000,
        minStockWarehouse: 1000,
        minStockBranch: 500,
        qty100ml: 5,
      }).success
    ).toBe(true);

    expect(
      productSchema.safeParse({
        name: "Botol 50ml",
        type: "BOTOL",
        sellPrice: 12000,
        minStockWarehouse: 20,
        minStockBranch: 10,
        totalBottleStock: 100,
      }).success
    ).toBe(true);
  });

  it("requires non-empty cart on checkout", () => {
    expect(
      checkoutSchema.safeParse({
        branchId: "11111111-1111-4111-8111-111111111111",
        items: [],
      }).success
    ).toBe(false);
  });
});
