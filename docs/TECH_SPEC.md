# Technical Architecture, Database Schema & API Contract — UCHI Parfume

## 1. Rekomendasi Tech Stack

Berdasarkan referensi di Specification Document (`Tailwind CSS`, `line-clamp`, `react-select`, `SweetAlert2`) serta kebutuhan operasional POS & Inventory multi-cabang:

| Layer | Rekomendasi Stack | Alasan Teknis |
| --- | --- | --- |
| **Frontend** | **Next.js (App Router) + TypeScript** atau **React + Vite + TS** | Komponen modular, `react-select` untuk Restok, `@tanstack/react-table` untuk sorting/pagination, `sweetalert2` untuk feedback konsisten |
| **Styling** | **Tailwind CSS v4** | Sesuai spec (`line-clamp`), token warna & font (`Poppins`, `Roboto`) mudah dipetakan dari `DESIGN.md` |
| **Backend / API** | **Next.js Route Handlers / NestJS / Express (REST API)** | Validasi schema via **Zod**, transaksi atomik DB untuk POS & Restok |
| **Database** | **PostgreSQL** (via **Prisma ORM**) | Transaksi ACID krusial agar stok gudang/cabang tidak pernah minus saat checkout/restok bersamaan |
| **Auth** | **JWT / Session Cookie (`HttpOnly`)** + `Remember Me` expiry | Mendukung auto-login aman + context `active_branch_id` di session |
| **Print Struk** | **Browser `@media print` (58mm/80mm CSS)** atau **ESC/POS Thermal Bridge** | Print nota langsung dari POS tanpa biaya tambahan |

---

## 2. Database Schema (ERD)

```mermaid
erDiagram
    users ||--o{ user_branches : assigned_to
    branches ||--o{ user_branches : has_staff
    branches ||--o{ branch_stocks : holds
    products ||--o{ branch_stocks : stocked_in
    products ||--o| warehouse_stocks : stored_in
    branches ||--o{ transactions : records
    users ||--o{ transactions : processed_by
    transactions ||--|{ transaction_items : contains
    products ||--o{ transaction_items : sold_as
    users ||--o{ restock_logs : executed_by
    branches ||--o{ restock_logs : target_branch
    restock_logs ||--|{ restock_items : includes
    products ||--o{ restock_items : restocked_as
    products ||--o{ stock_notifications : alerts_for
    branches ||--o{ stock_notifications : branch_alert

    users {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role "ADMIN | KARYAWAN"
        string avatar_url
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    branches {
        uuid id PK
        string name
        string address
        string image_url
        timestamp created_at
        timestamp updated_at
    }

    user_branches {
        uuid user_id PK,FK
        uuid branch_id PK,FK
        timestamp assigned_at
    }

    products {
        uuid id PK
        string name
        enum type "LITER | BOTOL"
        string image_url
        int buy_price
        int sell_price
        int min_stock_warehouse
        int min_stock_branch
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    warehouse_stocks {
        uuid product_id PK,FK
        int qty_100ml "Jumlah wadah 100ml (LITER)"
        int qty_200ml "Jumlah wadah 200ml (LITER)"
        int qty_250ml "Jumlah wadah 250ml (LITER)"
        int manual_ml "Stok curah ml manual (LITER)"
        int total_stock "ml utk LITER, pcs utk BOTOL"
        timestamp updated_at
    }

    branch_stocks {
        uuid id PK
        uuid branch_id FK
        uuid product_id FK
        int qty_100ml
        int qty_200ml
        int qty_250ml
        int manual_ml
        int total_stock "ml utk LITER, pcs utk BOTOL"
        int min_stock
        timestamp updated_at
    }

    transactions {
        uuid id PK
        string order_code UK "KUDDMMYYNNJJ"
        uuid branch_id FK
        uuid cashier_id FK
        string cashier_display_name "Nama atau ADMIN Nama"
        int total_items
        int subtotal
        int discount_amount
        int tax_amount
        int total_amount
        timestamp created_at
    }

    transaction_items {
        uuid id PK
        uuid transaction_id FK
        uuid product_id FK
        string product_name_snapshot
        enum product_type_snapshot "LITER | BOTOL"
        int quantity
        int unit_price
        int line_total
    }

    restock_logs {
        uuid id PK
        enum target_type "WAREHOUSE | BRANCH"
        uuid branch_id FK "NULL jika WAREHOUSE"
        uuid admin_id FK
        int total_stock_added
        string note
        timestamp created_at
    }

    restock_items {
        uuid id PK
        uuid restock_log_id FK
        uuid product_id FK
        int delta_100ml
        int delta_200ml
        int delta_250ml
        int delta_manual_ml
        int delta_total
    }

    stock_notifications {
        uuid id PK
        uuid product_id FK
        enum location_type "WAREHOUSE | BRANCH"
        uuid branch_id FK "NULL jika WAREHOUSE"
        int min_stock_threshold
        int current_stock_snapshot
        enum status "PERLU_RESTOK | SELESAI"
        timestamp triggered_at
        timestamp resolved_at
    }
```

---

## 3. Aturan Bisnis & Kalkulasi Kritis

### 3.1 Kalkulasi Stok `LITER` vs `BOTOL`
- **Produk `LITER`:**
  $$\text{total\_stock (ml)} = (qty\_100ml \times 100) + (qty\_200ml \times 200) + (qty\_250ml \times 250) + manual\_ml$$
  - Saat **POS Checkout**, unit transaksi bisa berbasis botol/takaran ml (mis. 1 unit jual = `sell_unit_ml`, atau qty unit langsung mengurangi `total_stock` dengan mekanisme *deduct* dari `manual_ml` lalu konversi wadah jika diperlukan). Pastikan kolom `sell_unit_ml` (default mis. `100` ml atau `1` ml sesuai harga jual per transaksi) disepakati dengan owner UCHI Parfume!
- **Produk `BOTOL`:**
  - `qty_100ml`, `qty_200ml`, `qty_250ml`, `manual_ml` di-set `0`; `total_stock` bernilai integer jumlah botol (`pcs`).

### 3.2 Generator `ID Pesanan` (`KUDDMMYYNNJJ`)
Contoh dari Notion: `KU1409020104`
- `KU`: Prefix statis *Karyawan Uchi*.
- `DDMMYY`: Tanggal transaksi (`140924` untuk 14 Sep 2024).
- `NN`: 2 digit nomor urut transaksi harian (atau per cabang per hari, di-pad `01`, `02`, ..., `99+`; gunakan atomic counter/sequence per tanggal agar bebas tabrakan).
- `JJ`: 2 digit jumlah total item terjual dalam transaksi tsb (`sum(quantity)`).

### 3.3 Pencatatan Kasir & Transaksi Atomik
1. **POS Checkout (`POST /api/pos/checkout`):**
   - Bungkus dalam `prisma.$transaction(async (tx) => { ... })`:
   - Gunakan *conditional update* (`WHERE branch_id = ? AND product_id = ? AND total_stock >= ?`) pada setiap item; jika `rowCount === 0`, `throw` error stok tidak cukup dan rollback seluruh transaksi.
   - Format `cashier_display_name`: jika `user.role === 'ADMIN'`, simpan `` `ADMIN ${user.name}` `` (sesuai PDF p.17); jika `KARYAWAN`, simpan `user.name`.
   - Setelah stok cabang berkurang, jalankan `syncStockNotification(tx, productId, 'BRANCH', branchId)`.
2. **Restok Cabang (`POST /api/restock/branch`):**
   - Bungkus dalam DB transaction: verifikasi & kurangi `warehouse_stocks` secara kondisional (`total_stock >= delta_total` serta per-ukuran kemasan bila `LITER`), lalu `upsert` + increment `branch_stocks`.
   - Panggil `syncStockNotification` untuk **Gudang** (mungkin baru saja turun <= min_stock!) dan **Cabang tujuan** (mungkin baru saja naik > min_stock → auto-resolve jadi `SELESAI`!).

### 3.4 Evaluasi Notifikasi Real-Time (`syncStockNotification`)
```ts
// Pseudo-logic yang dijalankan setiap mutasi stok (Checkout, Edit Gudang, Restok Gudang, Restok Cabang)
if (currentStock <= minStock) {
  // Upsert notifikasi status PERLU_RESTOK (jangan duplikasi jika sudah ada yang aktif utk product + lokasi sama)
} else {
  // Update notifikasi aktif (PERLU_RESTOK) utk product + lokasi tsb menjadi SELESAI, resolved_at = now()
}
```

---

## 4. Kontrak REST API Utama

### Auth & Profile
- `POST /api/auth/login` — Body `{ email, password, rememberMe }` → return `{ user, branches, activeBranchId? }`
- `POST /api/auth/select-branch` — Body `{ branchId }` → validasi `user_branches` → update session
- `POST /api/auth/logout`
- `GET /api/me` · `PATCH /api/me` (Edit Profile Mandiri: name, email, avatar, password)

### POS & Riwayat Kasir
- `GET /api/pos/products?branchId=&q=&type=&sort=` (`sort`: `bestseller` | `stock_desc` | `name_asc`)
- `POST /api/pos/checkout` — Body `{ branchId, items: [{ productId, quantity }], discount?, tax? }` → return receipt payload (`orderCode`, `cashierDisplayName`, `branch`, `items`, `total`)
- `GET /api/sales?branchId=&q=&period=&from=&to=&sortBy=&sortDir=&page=&limit=`
- `GET /api/sales/:id`

### Admin — Dashboard, Gudang, Restok
- `GET /api/admin/dashboard?branchId=&period=` → KPI Omzet, Top 5 Produk, Low-Stock Summary, Active Notification Count
- `GET /api/admin/warehouse/products?type=LITER|BOTOL&q=&stockStatus=&page=&limit=`
- `POST /api/admin/warehouse/products` (multipart/JSON)
- `PATCH /api/admin/warehouse/products/:id`
- `DELETE /api/admin/warehouse/products/:id` (soft delete)
- `POST /api/admin/restock/warehouse` — Body `{ note?, items: [{ productId, delta100ml?, delta200ml?, delta250ml?, deltaManualMl?, deltaTotal }] }`
- `POST /api/admin/restock/branch` — Body `{ branchId, note?, items: [...] }`
- `GET /api/admin/restock/history?location=&from=&to=&q=&sortBy=&sortDir=&page=&limit=`
- `GET /api/admin/restock/history/:id`

### Admin — Cabang, Karyawan, Notifikasi
- `GET /api/admin/branches?q=&sort=` · `POST /api/admin/branches` · `GET /api/admin/branches/:id` · `PATCH /api/admin/branches/:id`
- `GET /api/admin/branches/:id/products`
- `GET /api/admin/employees?q=&branchId=&sort=&page=&limit=` (filter ketat `role = 'KARYAWAN'`)
- `POST /api/admin/employees` · `GET /api/admin/employees/:id` · `PATCH /api/admin/employees/:id` · `DELETE /api/admin/employees/:id`
- `GET /api/admin/notifications?status=PERLU_RESTOK|SELESAI&type=&location=&date=&q=&sort=&page=&limit=`
- `GET /api/admin/notifications/unread-count`

---

## 5. Checklist Quality Gate Sebelum Production

1. `npx tsc --noEmit` → 0 errors.
2. Unit & Integration test untuk transaksi atomik POS Checkout, Restok Cabang anti-overstock, Order ID generator `KUDDMMYYNNJJ`, dan Auto-archive Notifikasi.
3. `npm run build` → sukses tanpa error.
4. Uji coba Tablet Landscape (`1366x1024`) dan Mobile (`375px`) untuk memastikan zero horizontal overflow dan touch target `>= 44px`.
