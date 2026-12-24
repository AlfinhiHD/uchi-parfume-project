# Project UCHI Parfume — POS, Gudang & Multi-Cabang

Repositori dokumentasi spesifikasi, design system, arsitektur teknis, dan aset desain FigCraft untuk pengembangan aplikasi web **UCHI Parfume**.

## Daftar Dokumen & Aset

- **[DESIGN.md](DESIGN.md)** — Semantic Design System (palet warna, tipografi `Poppins` + `Roboto`, komponen UI, layout `1366x1024`, receipt print spec, dan aturan anti-slop).
- **[docs/SPEC.md](docs/SPEC.md)** — Software Requirement & Functional Specification lengkap (gabungan PDF Spec 33 halaman, Notion *Project UCHI Parfume*, keputusan bisnis, RBAC, alur Login, POS, Nota `KUDDMMYYNNJJ`, Gudang, Restok, Cabang, Karyawan, Riwayat, Notifikasi, dan aturan global `NOTES ALL`).
- **[docs/TECH_SPEC.md](docs/TECH_SPEC.md)** — Arsitektur teknologi, Database Schema (ERD), kalkulasi stok Liter (`100ml/200ml/250ml/Manual`) vs Botol, transaksi atomik, dan kontrak REST API.
- **[docs/FIGMA_TO_FIGCRAFT.md](docs/FIGMA_TO_FIGCRAFT.md)** — Status aset desain & catatan migrasi Figma ke FigCraft.
- **[design/Uchi Parfume Project - Master.figcraft](design/Uchi%20Parfume%20Project%20-%20Master.figcraft)** — **Canonical Master** FigCraft: gabungan penuh `design/archive/Uchi Parfume Project (Copy).fig` (`5` halaman, `55` foto produk/cabang/ilustrasi tertanam, `15` flow prototype) + 4 layar Hi-Fi pelengkap (`Dashboard Admin`, `Riwayat Penjualan Multi-Cabang`, `Thermal Receipt`, `Edit Profile`) + perbaikan typo.
- **[design/archive/Uchi Parfume Project - Complete.figcraft](design/archive/Uchi%20Parfume%20Project%20-%20Complete.figcraft)** — Arsip referensi design tokens & missing screens awal.
- **[design/archive/Uchi Parfume Project.figcraft](design/archive/Uchi%20Parfume%20Project.figcraft)** — Arsip hasil import parsial sebelumnya.

---

## Aplikasi Web (Next.js App Router + PostgreSQL via Docker)

### Stack
- **Frontend & API:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4, `@tanstack/react-table`, `react-select`, `sweetalert2`, `lucide-react`
- **Database & ORM:** PostgreSQL 16 (`docker-compose.yml`) + Prisma ORM (`prisma/schema.prisma`)
- **Testing:** Vitest (`npm test`)

### Struktur Folder
```text
├── design/                # Aset desain FigCraft canonical & arsip Figma
├── docs/                  # SPEC.md, TECH_SPEC.md, dan panduan migrasi desain
├── prisma/                # Skema database Prisma & seed data awal
├── public/                # Aset gambar statis & folder uploads lokal
└── src/
    ├── app/               # Next.js App Router (halaman karyawan, admin, auth & API)
    ├── components/
    │   ├── layout/        # AppShell & ProfileModal
    │   ├── pos/           # PosWorkspace & ReceiptPrintModal
    │   ├── restock/       # RestockWorkspace
    │   ├── sales/         # SalesHistoryView
    │   └── ui/            # Komponen UI generik (EmptyState, PaginationBar, dll.)
    ├── lib/
    │   ├── client/        # Helper UI sisi klien (SweetAlert2)
    │   ├── server/        # Prisma, auth/session, page guards, notifikasi stok
    │   ├── domain.ts      # Kalkulasi bisnis & formatter bersama
    │   └── validators.ts  # Skema validasi Zod
    └── tests/             # Unit test Vitest (domain & validators)
```

### Menjalankan Lokal
1. Pastikan **Docker Desktop** aktif, lalu jalankan database PostgreSQL:
   ```powershell
   docker compose up -d
   ```
2. Salin environment (atau gunakan `.env` default lokal):
   ```powershell
   Copy-Item .env.example .env
   ```
3. Push skema Prisma & isi data awal (*seed*):
   ```powershell
   npx prisma db push
   npm run db:seed
   ```
4. Jalankan server pengembangan:
   ```powershell
   npm run dev
   ```
   Buka `http://localhost:3000`.

### Akun Demo Hasil Seed
| Role | Email | Password | Akses |
| --- | --- | --- | --- |
| **Admin Pusat** | `admin@uchiparfume.id` | `Admin123!` | Dashboard, POS, Gudang, Restok, Cabang, Karyawan, Riwayat, Notifikasi |
| **Kasir (2 Cabang)** | `frisda@uchiparfume.id` | `Kasir123!` | Modal Pilih Cabang (`Uchi Banjarnegara` / `Uchi Mandiraja`) → POS & Riwayat |
| **Kasir (1 Cabang)** | `juan@uchiparfume.id` | `Kasir123!` | Langsung ke POS `Purwokerto Perfume` |
| **Kasir (Semua Cabang)** | `salsa@uchiparfume.id` | `Kasir123!` | Akses semua cabang (*Freelance*) |
