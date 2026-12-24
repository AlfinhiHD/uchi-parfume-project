import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
  rememberMe: z.boolean().optional().default(false),
});

export const selectBranchSchema = z.object({
  branchId: z.string().uuid("Cabang tidak valid"),
});

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
    email: z.string().trim().email("Format email tidak valid"),
    avatarUrl: z.string().trim().nullable().optional(),
    currentPassword: z.string().optional().default(""),
    newPassword: z.string().optional().default(""),
    confirmPassword: z.string().optional().default(""),
  })
  .refine(
    (data) => {
      if (!data.newPassword) return true;
      return data.newPassword.length >= 6;
    },
    { message: "Kata sandi baru minimal 6 karakter", path: ["newPassword"] }
  )
  .refine(
    (data) => {
      if (!data.newPassword) return true;
      return data.newPassword === data.confirmPassword;
    },
    { message: "Konfirmasi kata sandi tidak cocok", path: ["confirmPassword"] }
  );

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Nama produk minimal 2 karakter").max(120),
    type: z.enum(["LITER", "BOTOL"]),
    imageUrl: z.string().trim().nullable().optional(),
    bottleUnitLabel: z.string().trim().max(60).nullable().optional(),
    sellUnitMl: z.coerce.number().int().min(1, "Ukuran jual minimal 1").default(100),
    buyPrice: z.coerce.number().int().min(0, "Harga beli tidak boleh negatif").default(0),
    sellPrice: z.coerce.number().int().min(100, "Harga jual wajib diisi (>= Rp 100)"),
    minStockWarehouse: z.coerce.number().int().min(0, "Minimum stok gudang >= 0"),
    minStockBranch: z.coerce.number().int().min(0, "Minimum stok cabang >= 0"),
    qty100ml: z.coerce.number().int().min(0).default(0),
    qty200ml: z.coerce.number().int().min(0).default(0),
    qty250ml: z.coerce.number().int().min(0).default(0),
    manualMl: z.coerce.number().int().min(0).default(0),
    totalBottleStock: z.coerce.number().int().min(0).default(0),
  })
  .refine(
    (d) => {
      if (d.type === "LITER") {
        return d.qty100ml >= 0 && d.qty200ml >= 0 && d.qty250ml >= 0 && d.manualMl >= 0;
      }
      return d.totalBottleStock >= 0;
    },
    { message: "Stok awal tidak boleh negatif" }
  );

export const restockItemInputSchema = z.object({
  productId: z.string().uuid(),
  delta100ml: z.coerce.number().int().min(0, "Penambahan 100ml tidak boleh negatif").default(0),
  delta200ml: z.coerce.number().int().min(0, "Penambahan 200ml tidak boleh negatif").default(0),
  delta250ml: z.coerce.number().int().min(0, "Penambahan 250ml tidak boleh negatif").default(0),
  deltaManualMl: z.coerce.number().int().min(0, "Penambahan manual ml tidak boleh negatif").default(0),
  deltaBottleQty: z.coerce.number().int().min(0, "Penambahan botol tidak boleh negatif").default(0),
});

export const restockWarehouseSchema = z.object({
  note: z.string().trim().max(500).optional().nullable(),
  items: z.array(restockItemInputSchema).min(1, "Minimal 1 produk restok harus ditambahkan"),
});

export const restockBranchSchema = z.object({
  branchId: z.string().uuid("Cabang tujuan wajib dipilih"),
  note: z.string().trim().max(500).optional().nullable(),
  items: z.array(restockItemInputSchema).min(1, "Minimal 1 produk restok harus ditambahkan"),
});

export const checkoutSchema = z.object({
  branchId: z.string().uuid("Cabang aktif tidak valid"),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.coerce.number().int().min(1, "Jumlah minimal 1"),
      })
    )
    .min(1, "Keranjang tidak boleh kosong"),
  discountAmount: z.coerce.number().int().min(0).optional().default(0),
  taxPercent: z.coerce.number().min(0).max(100).optional().default(0),
});

export const branchSchema = z.object({
  name: z.string().trim().min(2, "Nama cabang wajib diisi").max(120),
  address: z.string().trim().min(5, "Lokasi/alamat cabang wajib diisi").max(300),
  imageUrl: z.string().trim().nullable().optional(),
});

export const createEmployeeSchema = z
  .object({
    name: z.string().trim().min(2, "Nama karyawan wajib diisi").max(120),
    email: z.string().trim().email("Format email tidak valid"),
    password: z.string().min(6, "Kata sandi minimal 6 karakter"),
    confirmPassword: z.string().min(6, "Konfirmasi kata sandi wajib diisi"),
    allBranches: z.boolean().optional().default(false),
    branchIds: z.array(z.string().uuid()).optional().default([]),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  })
  .refine((d) => d.allBranches || d.branchIds.length > 0, {
    message: "Pilih minimal 1 cabang atau Semua Cabang",
    path: ["branchIds"],
  });

export const updateEmployeeSchema = z
  .object({
    name: z.string().trim().min(2, "Nama karyawan wajib diisi").max(120),
    email: z.string().trim().email("Format email tidak valid"),
    password: z.string().optional().default(""),
    confirmPassword: z.string().optional().default(""),
    allBranches: z.boolean().optional().default(false),
    branchIds: z.array(z.string().uuid()).optional().default([]),
  })
  .refine(
    (d) => !d.password || d.password.length >= 6,
    { message: "Kata sandi baru minimal 6 karakter", path: ["password"] }
  )
  .refine(
    (d) => !d.password || d.password === d.confirmPassword,
    { message: "Konfirmasi kata sandi tidak cocok", path: ["confirmPassword"] }
  )
  .refine((d) => d.allBranches || d.branchIds.length > 0, {
    message: "Pilih minimal 1 cabang atau Semua Cabang",
    path: ["branchIds"],
  });
