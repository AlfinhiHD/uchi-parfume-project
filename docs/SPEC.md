# Software Requirement & Functional Specification — UCHI Parfume POS & Inventory System

**Version:** 1.0.0  
**Last Updated:** 2026-12-24  
**Team Context:** PM & FE (Alfinhi Hajid Dhia), UI/UX (Frisda Dita Isnaini), BE (Juan Azhar)  
**Primary Sources:** Specification Document PDF (33 slides), Notion *Project UCHI Parfume*, and Figma/FigCraft Prototype (`Uchi Parfume Project`).

---

## 1. Ringkasan Proyek & Target Sistem

**UCHI Parfume** adalah sistem aplikasi web Point of Sale (POS), manajemen gudang pusat, distribusi stok cabang, serta pelaporan penjualan dan notifikasi stok menipis.

### 1.1 Target Pengguna & Perangkat
| Role | Konteks Penggunaan | Target Perangkat Utama | Prioritas UX |
| --- | --- | --- | --- |
| **Karyawan (Kasir)** | Transaksi harian di cabang toko | **Tablet Landscape (`1366x1024`)** & Responsive Web | Sentuhan mudah (tombol besar >= 44px), alur kasir cepat, minim salah input, mudah dipahami pengguna awam |
| **Admin (Owner / Pengelola Gudang)** | Monitoring omzet, kelola gudang pusat, restok cabang, kelola karyawan & cabang | **Laptop/Desktop (`>= 1280px`)** & Tablet Landscape | Fungsionalitas utama di atas ornamen, data real-time, validasi ketat anti-selisih stok |

### 1.2 Timeline & Rencana Sprint (Referensi Notion & PDF)
Total estimasi pengembangan: **2 Bulan** (terbagi menjadi 3 fase):
1. **Pre-Development (1–2 Minggu):** User Story, Story Point, Dev Checklist, Design System & Hi-Fi Prototype, kesepakatan logika bisnis (lihat Section 2).
2. **Development (4 Minggu / 4 Sprint):**
   - **Sprint 1:** Auth, Multi-role RBAC, Branch Assignment, Master Karyawan & Cabang.
   - **Sprint 2:** Master Gudang (Produk Liter & Botol) + Restok Gudang & Restok Cabang (dengan atomic stock locking & draft persistence).
   - **Sprint 3:** Point of Sale (POS), Order ID Generator (`KUDDMMYYNNJJ`), Thermal Receipt (`Cetak Nota`), Riwayat Penjualan & Riwayat Restok.
   - **Sprint 4:** Dashboard Analytics (Omzet, Top 5 Produk, Alert Stok), Real-time Notifikasi Stok Menipis, Edit Profile Mandiri.
3. **Post-Development / Testing & Bug Fixing (2 Minggu):** Dev Testing, UAT bersama kasir/admin toko, deployment & monitoring.

---

## 2. Keputusan Desain & Bisnis yang Harus Dikunci (Resolution Matrix)

Dokumen sumber (PDF slide *Need Discussed* & *Yang Belum Jelas* + Notion *Question* & *Notes Nanti*) mencatat beberapa poin yang belum diputuskan final. Berikut **rekomendasi standar implementasi** beserta alternatifnya agar tim langsung bisa coding tanpa blokir:

| ID | Topik Ambigu di Sumber | Sumber | Rekomendasi Implementasi (Default) |
| --- | --- | --- | --- |
| **DEC-01** | **Tampilan Halaman Gudang (Opsi 1 vs Opsi 2)** | PDF p.18–20, Figma | Gunakan **Opsi 2 (Tabbed View)**: Tab 1 `Produk Liter` & Tab 2 `Produk Botol`, dengan tombol dropdown `+ Tambah Produk` (`Produk Liter` / `Produk Botol`) & `Restok` (`Restok Gudang` / `Restok Cabang`) tetap di atas tabs. Search & Filter tersedia per tab. |
| **DEC-02** | **Tambah Produk Liter vs Botol** | PDF p.20 vs Figma `9731` | Pisahkan form/modal **Tambah Produk Liter** (input wadah `100ml`, `200ml`, `250ml`, `Manual ml`) dan **Tambah Produk Botol** (input `Total Stok` dalam `pcs` + `Satuan/Ukuran Opsional` mis. `Botol 50ML`), menggantikan form lama di Figma yang menggabung field Botol & Ukuran. |
| **DEC-03** | **Filter di Halaman Gudang** | PDF p.20 ("masih bingung") | Sediakan Filter: **Status Stok** (`Semua`, `Stok Aman`, `Menipis`, `Habis`) dan **Rentang Harga / Urutan Stok** (`Stok Terbanyak`, `Stok Terdikit`). |
| **DEC-04** | **Stok Botol vs Liter saat Restok & Jual** | PDF p.31, Notion Excel | **Produk Liter** disimpan sebagai total `ml` + rincian kemasan gudang (`100ml`, `200ml`, `250ml`, `manual_ml`), dimana `total_ml = (qty_100 * 100) + (qty_200 * 200) + (qty_250 * 250) + manual_ml`. **Produk Botol** (botol kosong / kemasan / barang non-curah seperti `Absolut`, `Botol BT 01 50ML`, dll.) dihitung dalam satuan `pcs` (integer), bukan liter. |
| **DEC-05** | **Akun Kasir per Orang vs per Cabang & Multi-Cabang** | PDF p.8, p.26, Notion | **Akun per Orang (Individual Employee Account)** dengan relasi *many-to-many* (`user_branches`). Jika 1 cabang → langsung masuk POS cabang tsb. Jika `> 1` cabang → tampil modal pilih cabang + konfirmasi. Jika semua cabang → label `"Semua Cabang"` (Freelance). |
| **DEC-06** | **Draft Restok Gudang** | PDF p.31 | Simpan draft item restok di `localStorage` per `user_id` + `mode` (`restock_warehouse_draft` / `restock_branch_draft`). Tampilkan prompt konfirmasi simpan/pulihkan draft jika user keluar sebelum klik `Restok`. |
| **DEC-07** | **Tax & Discount di POS / Nota** | Notion p.3 (`c. Desain Nota`) | Dukung field opsional `discount` (Rp / %) dan `tax` (%) per cabang atau transaksi (default `0` sesuai Figma *Summary Order* saat ini), namun struktur DB & Nota sudah siap menampilkan baris Diskon & Pajak bila diaktifkan (> 0). |
| **DEC-08** | **Parameter Notifikasi Stok Menipis** | PDF p.24 | Setiap produk (baik di Gudang maupun per Cabang) memiliki field `min_stock` (default: `500 ml` untuk Liter, `10 pcs` untuk Botol, dapat diubah per item). Jika `current_stock <= min_stock`, sistem otomatis membuat/mengaktifkan notifikasi `PERLU_RESTOK`. Jika setelah restok `current_stock > min_stock`, status otomatis berubah menjadi `SELESAI` (Archived). |
| **DEC-09** | **Lupa Password & Edit Profile** | Notion & PDF p.31 | **Lupa Password:** Di halaman Login, tampilkan link `Lupa Password?` yang mengarahkan ke panduan kontak Admin (karena Admin berhak mengelola/mereset password karyawan di menu Karyawan) atau reset email token bila SMTP aktif. **Edit Profile:** Melalui menu avatar di Header kanan atas (ubah Nama, Email, Foto, Ubah Password). |

---

## 3. Role, Hak Akses (RBAC), & Struktur Navigasi

### 3.1 Karyawan (Kasir)
- **Akses Cabang:** Terbatas pada cabang yang dipilih saat login (atau satu-satunya cabang yang ditugaskan).
- **Menu Sidebar (2 Menu):**
  1. `Point of Sale` (`/pos`)
  2. `Riwayat Penjualan` (`/history/sales`)
- **Header:** Logo/Nama Cabang aktif, Notifikasi (opsional status cabang), Profile Dropdown (`Edit Profile`, `Ganti Cabang` jika multi-cabang, `Keluar`).

### 3.2 Admin
- **Akses:** Global (Gudang Pusat + Semua Cabang).
- **Menu Sidebar (7 Group / 8 Sub-Menu + Notifikasi):**
  1. `Dashboard` (`/admin/dashboard`)
  2. `Point of Sale` (`/admin/pos`)
  3. `Gudang` (`/admin/warehouse`)
  4. `Restok` (Expandable Sub-menu):
     - `Restok Gudang` (`/admin/restock/warehouse`)
     - `Restok Cabang` (`/admin/restock/branch`)
  5. `Cabang` (`/admin/branches`)
  6. `Karyawan` (`/admin/employees`)
  7. `Riwayat` (Expandable Sub-menu):
     - `Riwayat Restok` (`/admin/history/restock`)
     - `Riwayat Penjualan` (`/admin/history/sales`)
  8. `Notifikasi` (`/admin/notifications`) — tampil di sidebar dengan badge counter `Notifikasi (N)` + ikon lonceng di Header.

---

## 4. Spesifikasi Fungsional Per Halaman

### 4.1 Autentikasi & Manajemen Profil

#### A. Halaman Login (`/login`)
- **Input:** `Email` (wajib, format email valid) dan `Kata Sandi` (wajib, dengan toggle ikon mata *show/hide*).
- **Checkbox:** `Ingat saya` (memperpanjang sesi/refresh token atau auto-login).
- **Tombol `Masuk`:**
  - **Disabled** jika ada field kosong atau format email tidak valid secara sintaks.
  - Saat submit, tampilkan loading state di tombol agar tidak double-submit.
  - Jika email/password salah → tampilkan validasi error jelas di bawah field / alert banner.
- **Alur Pasca-Login:**
  1. Cek role user:
     - **Admin:** Tampilkan SweetAlert2 sukses login → redirect ke `/admin/dashboard`.
     - **Karyawan dengan `0` cabang:** Tolak masuk dengan pesan *"Akun belum ditugaskan ke cabang mana pun. Hubungi Admin."*
     - **Karyawan dengan `1` cabang:** Otomatis set cabang aktif, tampilkan SweetAlert2 sukses → redirect ke `/pos`.
     - **Karyawan dengan `> 1` cabang:** Tampilkan **Dialog Pilih Cabang** (dropdown daftar cabang yang ditugaskan). Saat user memilih dan klik lanjut → tampilkan **Alert Konfirmasi** (*"Masuk ke Cabang X?"*) → setelah dikonfirmasi, set `active_branch_id` dan redirect ke `/pos`.

#### B. Edit Profile Mandiri (`/profile` atau Modal dari Header Avatar)
- Dapat diakses oleh Admin maupun Karyawan melalui dropdown avatar di pojok kanan atas Header.
- Field: Foto Profil (opsional upload), Nama Lengkap, Email, Ganti Kata Sandi (Password Lama, Password Baru, Konfirmasi Password Baru).
- Validasi & SweetAlert2 konfirmasi sukses/gagal.

---

### 4.2 Halaman Point of Sale (POS) — Karyawan & Admin

- **Scope Data:**
  - **Karyawan:** Hanya menampilkan produk & sisa stok milik `active_branch_id`.
  - **Admin:** Dapat memilih cabang tempat ia bertugas di POS (default cabang utama/terakhir dipilih).
- **Area Kiri (Katalog Produk):**
  - Search bar real-time berdasarkan nama produk.
  - Filter & Sort dropdown:
    - Jenis (`Semua`, `Produk Liter`, `Produk Botol`)
    - Urutan (`Terlaris` [default sesuai Notion], `Stok Terbanyak`, `Nama A–Z`)
  - Grid Kartu Produk (3 kolom pada Tablet Landscape):
    - Foto Produk (fallback icon/ilustrasi parfum rapi jika foto kosong)
    - Nama Produk
    - Harga Jual (`Rp XX.XXX`)
    - Keterangan sisa stok: `Tersedia X ml` (untuk Liter) atau `Tersedia X botol` (untuk Botol).
    - Indikator badge jumlah terpilih di pojok kanan atas kartu jika produk sudah masuk keranjang (seperti desain Figma badge biru `1`, `2`).
    - Produk dengan stok `0` ditandai visual `Stok Habis` dan tidak dapat ditambahkan ke keranjang.
- **Area Kanan (`Detail Pesanan` / Keranjang):**
  - Header `Detail Pesanan` + tombol teks `Batalkan` (merah) untuk mengosongkan keranjang (dengan konfirmasi jika item > 0).
  - Empty state saat kosong: *"Belum ada pesanan"* + tombol `Checkout` dalam status disabled.
  - Daftar item keranjang: Nama Produk, Harga Line Total, ikon Hapus (trash merah), dan kontrol stepper besar `-` `[qty]` `+` (plus input angka langsung atau preset ukuran bila varian volume dijual per paket/ml).
  - Validasi kuantitas: Tombol `+` berhenti & memberi feedback jika mencapai batas stok tersedia di cabang.
  - Summary: `Jumlah` total item, `Sub Total`, (`Diskon` & `Pajak` jika aktif > 0), `Total`.
  - Tombol CTA besar `Checkout`.
- **Alur Checkout & Nota Pembelian:**
  1. Klik `Checkout` → buka **Dialog Rangkuman Pesanan**:
     - Header: `Rangkuman Pesanan`, tombol `Batal` (merah) dan `Cetak Nota` (biru).
     - Metadata: `Tanggal` (`DD / MM / YYYY, HH:mm`), `ID Pesanan` berformat **`KUDDMMYYNNJJ`** (contoh: `KU1409020104` — `KU`: Karyawan Uchi, `DDMMYY`: tanggal-bulan-tahun, `NN`: nomor urut transaksi harian, `JJ`: total jumlah item dibeli), `Nama Kasir`, dan `Nama Cabang`.
     - Daftar rincian item, qty, harga satuan, subtotal, total.
  2. Klik `Cetak Nota` (atau `Konfirmasi & Cetak Nota`):
     - Backend menjalankan **Database Transaction (ACID)**: verifikasi stok cabang cukup → kurangi stok cabang → simpan `transactions` & `transaction_items` → evaluasi notifikasi stok menipis (`stock <= min_stock`).
     - **Pencatatan Nama Kasir (Aturan Khusus Admin):**
       - Jika dilakukan Karyawan → catat nama karyawan (mis. `Frisda Dita Isnaini`).
       - Jika dilakukan Admin → prefix wajib **`ADMIN <Nama>`** (contoh: `ADMIN Alfin`).
     - Tampilkan SweetAlert2 `Berhasil!` dengan opsi langsung cetak struk (`window.print()` thermal CSS 58mm/80mm) yang memuat: Logo UCHI Parfume, Nama & Alamat Cabang, Tanggal, ID Order, Kasir, Rincian Produk, Subtotal, Diskon/Pajak (jika ada), Total Bayar, dan Barcode/QR ID Order.
     - Jika stok cabang tidak cukup akibat transaksi paralel → rollback dan tampilkan SweetAlert2 `Gagal!` beserta rincian produk yang stoknya kurang.

---

### 4.3 Halaman Riwayat Penjualan (Karyawan & Admin)

- **Perbedaan Scope:**
  - **Karyawan:** Hanya menampilkan transaksi dari cabang tempat ia login. Tidak ada kolom Lokasi.
  - **Admin (`/admin/history/sales`):** Menampilkan transaksi semua cabang, **ditambah kolom `Lokasi` (Nama Cabang)** dan **filter `Lokasi`**.
- **Kolom Tabel:**
  1. `No` (nomor urut mengikuti halaman pagination)
  2. `Tanggal & Waktu` (format `MM/DD/YY, HH:mm` sesuai PDF p.12, sortable)
  3. `Nama Barang` (format ringkas: `"Black Orchid (1x), Red Rose (3x)..."` dengan `line-clamp` + `max-width` + **Tooltip** menampilkan daftar lengkap saat hover/tap)
  4. `Total Harga` (format `Rp XX.XXX`, sortable)
  5. `Nama Kasir` (menampilkan nama karyawan atau `ADMIN Alfin`)
  6. *(Khusus Admin)* `Lokasi` (Nama Cabang)
  7. `Aktivitas` / Tombol `Detail`
- **Kontrol Toolbar:**
  - Search by Nama Kasir atau Nama Produk yang dibeli.
  - Filter Waktu: `Semua`, `Hari Ini`, `Minggu Ini`, `Bulan Ini`, dan `Custom Range (Tanggal Awal – Tanggal Akhir)`.
  - *(Khusus Admin)* Filter Lokasi Cabang.
  - Sortable header langsung pada kolom `Tanggal` & `Total Harga` (dengan indikator panah naik/turun yang jelas; default: **Terbaru**).
  - Pagination otomatis muncul jika data > 5 baris + dropdown pengatur jumlah baris per halaman (`5`, `10`, `25`, `50`).
- **Modal Detail Penjualan:** Menampilkan `ID Pesanan` (`KUDDMMYYNNJJ`), Tanggal/Jam, Cabang, Kasir, tabel item lengkap beserta qty & harga, Total, serta tombol `Cetak Ulang Nota`.

---

### 4.4 Halaman Dashboard Admin (`/admin/dashboard`)

Bertujuan menampilkan ringkasan operasional secara real-time dalam satu layar:
1. **KPI Summary Cards (Atas):**
   - **Omzet Penjualan Hari Ini / Bulan Ini** (dengan pembanding atau filter rentang/cabang)
   - **Total Transaksi**
   - **Total Aset / Stok Gudang** (opsional ringkasan Liter & Botol)
   - **Notifikasi Stok Menipis Aktif** (klik untuk langsung ke halaman Notifikasi)
2. **Tabel / List 5 Produk Terlaris:**
   - Menampilkan Top 5 produk berdasarkan total kuantitas/ml terjual (dapat difilter per cabang atau global), kolom: Peringkat, Nama Produk, Jenis (`Liter`/`Botol`), Total Terjual, Sisa Stok Cabang/Gudang.
3. **Tabel Ringkasan Notifikasi Stok Menipis (Real-time):**
   - Menampilkan produk yang stoknya `<= min_stock` baik di Gudang maupun Cabang beserta lokasi & tombol aksi cepat `Restok`.

---

### 4.5 Halaman Gudang Admin (`/admin/warehouse`)

Halaman inti admin untuk memantau dan menambah master produk di gudang pusat.

- **Header Action Area (Di atas Tabs):**
  - Search Bar (mencari Nama Produk pada tab aktif).
  - Filter Dropdown (Status Stok: Semua / Menipis / Habis, dan Sortir Stok).
  - Tombol Dropdown **`Restok`**:
    - `Restok Gudang` → navigasi ke `/admin/restock/warehouse`
    - `Restok Cabang` → navigasi ke `/admin/restock/branch`
  - Tombol Dropdown **`+ Tambah Produk`**:
    - `Produk Liter` → halaman/modal Tambah Produk Liter
    - `Produk Botol` → halaman/modal Tambah Produk Botol
- **Struktur Tabs:**
  - **Tab 1: `Produk Liter`**
    - Kolom: `Nama Produk`, `Stok Gudang` (sub-kolom `100ml`, `200ml`, `250ml`, `Manual`), `Total Stok` (dalam `ml`), `Harga Beli` *(opsional/hidden toggle)*, `Harga Jual`, `Aktivitas` (`Ubah`, `Hapus`).
  - **Tab 2: `Produk Botol`**
    - Kolom: `Nama Produk`, `Total Stok` (pcs), `Harga Jual`, `Aktivitas` (`Ubah`, `Hapus`).
- **Tambah & Edit Produk (Terpisah sesuai Jenis):**
  - **Form Produk Liter:** Foto Produk (upload + preview), `Nama Produk*`, `Harga Beli`, `Harga Jual*`, `Minimum Stok (ml)*`, Input Stok Awal (`100 ml` qty, `200 ml` qty, `250 ml` qty, `Manual ml`), Auto-calculated `Total Stok (ml)`.
  - **Form Produk Botol:** Foto Produk (upload + preview), `Nama Produk*`, `Harga Beli`, `Harga Jual*`, `Minimum Stok (pcs)*`, `Total Stok (pcs)*`.
  - Validasi: Tombol `Simpan Produk` disabled sampai seluruh field wajib valid.
- **Hapus Produk:** Klik `Hapus` → wajib muncul **Dialog Konfirmasi** (*"Hapus produk X dari gudang?"*) → SweetAlert2 sukses/gagal. (Dicegah/diperingatkan jika produk masih memiliki riwayat aktif; gunakan *soft delete* `deleted_at` agar riwayat penjualan/restok lama tetap utuh).

---

### 4.6 Halaman Restok Admin (`/admin/restock/*`)

Halaman Restok tidak menampilkan list riwayat (riwayat ada di menu `Riwayat -> Riwayat Restok`), melainkan murni workspace input batch restok.

#### A. Restok Gudang (`/admin/restock/warehouse`)
- **Form Input Item Restok:**
  - **Nama Produk (Searchable Autocomplete / `react-select`):** Hanya menampilkan produk yang **sudah terdaftar di Gudang**. Jika belum ada, tampilkan info/CTA mengarahkan ke menu `+ Tambah Produk` terlebih dahulu.
  - **Auto-Populate Stok Saat Ini:** Saat produk dipilih, form otomatis menampilkan jenis produk (`Liter` atau `Botol`) dan stok eksisting saat ini (mis. `100ml`, `200ml`, `250ml`, `Manual` untuk Liter; atau `Jumlah Botol` untuk Botol).
  - **Aturan Penambahan Stok (Additive-Only):** Admin hanya dapat **menambahkan** jumlah stok (input penambahan `>= 0`, minimal ada penambahan `> 0`; tidak boleh mengurangi/membuat stok menjadi minus lewat form restok).
  - Tombol `Tambah ke Daftar` aktif **hanya jika seluruh input item valid**.
- **Tabel Staging (Daftar Produk Akan Direstok):**
  - Menampilkan item yang ditambahkan sementara beserta jumlah penambahannya.
  - Setiap baris memiliki tombol **`Ubah`** (mengembalikan data baris tersebut ke form di atas untuk diedit) dan **`Hapus`** (menghapus baris dari staging tabel).
- **Catatan Restok (Opsional):** Textarea opsional untuk keterangan supplier/alasan restok.
- **Draft Persistence (`localStorage`):**
  - Perubahan di tabel staging otomatis tersimpan sebagai draft lokal agar data tidak hilang jika admin berpindah halaman (mis. untuk menambah produk baru di Gudang terlebih dahulu). Tampilkan alert/banner pemulihan draft (*"Anda memiliki draft restok yang belum diselesaikan"*).
- **Tombol Aksi Utama:**
  - `Batal` (mengosongkan draft setelah konfirmasi)
  - `Restok` (aktif hanya jika minimal terdapat **1 baris** di tabel staging) → simpan ke DB secara atomik + catat di `Riwayat Restok` + evaluasi ulang status `Notifikasi` (`Selesai` jika sudah > min_stock) → SweetAlert2 `Berhasil!`.

#### B. Restok Cabang (`/admin/restock/branch`)
- **Input Tambahan di Atas Form:** Dropdown **Pilih Cabang Tujuan** (`Cabang 1`, `Cabang 2`, dst.).
- **Produk yang Dipilih:** Tetap mengambil referensi dari master produk yang tersedia di **Gudang**.
- **Validasi Anti-Overstock:**
  - Restok ke cabang akan **mengurangi stok di Gudang** dan **menambah stok di Cabang tujuan** (jika produk belum ada di cabang tsb, otomatis dibuatkan record `branch_stocks`-nya).
  - Sistem **wajib memvalidasi** setiap input (dan total akumulasi item yang sama di tabel staging) agar jumlah transfer **tidak melebihi stok yang tersedia di Gudang**. Jika melebihi, tombol tambah/submit dinonaktifkan dan tampilkan pesan error spesifik (mis. *"Stok Gudang tersisa 1.000 ml, tidak cukup untuk mengirim 1.500 ml"*).
- Selebihnya (staging table Ubah/Hapus, Catatan opsional, Draft, tombol Restok/Batal) identik dengan **Restok Gudang**.

---

### 4.7 Halaman Cabang Admin (`/admin/branches`)

- **Tampilan Utama (Card Grid Cabang):**
  - Menampilkan seluruh cabang dalam bentuk Card berisi: Foto Cabang, Nama Cabang, Lokasi/Alamat, dan `Terakhir Diubah` (`last_updated`).
  - Search berdasarkan Nama Cabang, serta Sorting (`Nama A–Z`, `Terbaru Diubah`).
  - Tombol `+ Tambah Cabang` (Modal/Page tambah cabang baru: Nama, Lokasi, Foto).
- **Halaman Detail Cabang (`/admin/branches/:id`):**
  - Klik salah satu card cabang → masuk halaman detail dengan **2 Tabs**:
    1. **Tab `Detail Cabang`:** Form untuk melihat dan mengubah Nama Cabang, Lokasi/Alamat, Foto Cabang, serta daftar karyawan yang ditugaskan di cabang tsb.
    2. **Tab `Daftar Produk`:** Menampilkan produk yang ada di cabang tersebut dalam **tampilan Card** (identik dengan kartu produk di POS cabang tsb: Foto, Nama, Harga Jual, Sisa Stok) atau toggle lihat tabel Liter/Botol, guna memantau ketersediaan cabang.

---

### 4.8 Halaman Karyawan Admin (`/admin/employees`)

- **Aturan Ketat:** **TIDAK ada data Admin** yang boleh ditampilkan di tabel/halaman ini (hanya user dengan role `KARYAWAN`).
- **Kolom Tabel:**
  1. `Nama Karyawan`
  2. `Email`
  3. `Cabang`:
     - 1 cabang → tampilkan nama cabang (mis. `Cabang Braga`).
     - `> 1` cabang (tetapi tidak semua) → tampilkan ringkas mis. `"Cabang 1, Cabang 2.."` dengan **Tooltip** berisi seluruh daftar cabangnya.
     - Semua cabang aktif → tampilkan badge **`Semua Cabang`** *(Freelance)*.
  4. `Ditambahkan Pada` (`created_at`)
  5. `Terakhir Diubah` (`updated_at`)
  6. `Aktivitas`: Tombol `Detail` dan `Hapus`.
- **Kontrol Toolbar:**
  - Search by Nama Karyawan.
  - Filter by Cabang (termasuk opsi `Semua Cabang / Freelance`).
  - Sortir: `Dibuat Terbaru`, `Dibuat Terlama`, `Terakhir Diubah Terbaru`, `Terakhir Diubah Terlama`.
  - Tombol `+ Tambah Karyawan`.
- **Modal Tambah Karyawan:**
  - Input: `Nama*`, `Email*`, `Penugasan Cabang*` (multi-select checkbox atau opsi *"Semua Cabang"*), `Kata Sandi*`, `Konfirmasi Kata Sandi*`.
- **Modal Detail & Ubah Karyawan:**
  - **Mode Lihat (Default):** Menampilkan semua field secara read-only termasuk kata sandi (tersamar / terenkripsi yang dapat dilihat/di-reset jika diset admin melalui **ikon mata**; *catatan keamanan:* untuk aplikasi produksi modern, password disimpan sebagai hash `bcrypt`/`argon2` — tampilkan placeholder terproteksi pada mode lihat dan sediakan field *Password Baru* saat **Mode Ubah**).
  - **Tombol `Ubah`:** Mengubah modal ke mode edit dengan field `Nama`, `Email`, `Cabang`, `Password Baru (opsional/wajib jika ganti)`, `Konfirmasi Password`, serta tombol `Simpan` dan `Batal` (jika klik `Batal`, kembali ke Mode Lihat tanpa menyimpan perubahan).
- **Hapus Karyawan:** Konfirmasi dialog terlebih dahulu sebelum menonaktifkan/menghapus akun karyawan.

---

### 4.9 Halaman Riwayat Restok Admin (`/admin/history/restock`)

- **Kolom Tabel:**
  1. `No`
  2. `Tanggal & Jam Restok` (sortable)
  3. `Nama Barang` (ringkasan e.g. `"Black Orchid, Red Rose, Po..."` dengan `line-clamp` + **Tooltip** daftar lengkap)
  4. `Total Stok Restok` (sortable)
  5. `Lokasi Restok` (`Gudang` atau nama `Cabang X`)
  6. `Nama Admin` (admin yang mengeksekusi restok)
  7. `Aktivitas` / Tombol `Detail`
- **Kontrol Toolbar:**
  - Search by Nama Admin atau Nama Barang yang direstok.
  - Filter kombinasi: `Lokasi` (`Semua`, `Gudang`, `Cabang ...`) **+** `Rentang Waktu` (`Hari Ini`, `Minggu Ini`, `Bulan Ini`, `Custom Range`).
  - Sorting kolom langsung: `Tanggal & Jam` (default Terbaru) dan `Total Stok`.
  - Pagination (> 5 baris).
- **Modal Detail Restok:** Menampilkan ID Restok, Tanggal & Jam, Lokasi Tujuan, Nama Admin, Catatan Restok (jika ada), serta tabel item produk dan jumlah penambahannya.

---

### 4.10 Halaman Notifikasi Admin (`/admin/notifications`)

- **Akses:** Klik ikon lonceng di Header atau menu `Notifikasi (N)` di Sidebar (angka `N` menunjukkan jumlah notifikasi aktif berstatus `Perlu Restok` secara real-time).
- **Struktur Tabs:**
  1. **Tab `Perlu Restok`:** Daftar produk yang saat ini `current_stock <= min_stock`.
  2. **Tab `Selesai` (Archived):** Daftar produk yang sebelumnya masuk notifikasi dan kini stoknya sudah diisi ulang sehingga `current_stock > min_stock` (berpindah otomatis ke tab `Selesai`).
- **Kolom Tabel:**
  1. `Tanggal` (waktu alert terpicu / selesai, sortable)
  2. `Nama Produk`
  3. `Jenis Produk` (`Botol` atau `Liter`)
  4. `Minimum Stok` (parameter batas, sortable)
  5. `Stok Sekarang` (total stok saat ini)
  6. `Lokasi` (`Gudang` atau `Cabang X`)
  7. `Status` (Badge `Perlu Restok` merah/oranye atau `Selesai` hijau)
  8. *(Opsional aksi cepat)* Tombol `Restok` (mengarahkan ke `/admin/restock/warehouse` atau `/admin/restock/branch` dengan produk & lokasi pre-selected).
- **Kontrol Toolbar:** Search by Nama Produk, Filter by `Jenis` (`Liter`/`Botol`), `Lokasi` (`Gudang`/`Cabang`), dan `Tanggal`, serta Sorting (`Terbaru` [default], `Terlama`, `Minimum Stok`).

---

## 5. Aturan UI/UX Global (`NOTES ALL`)

Aturan wajib berikut berlaku pada **seluruh halaman** tanpa pengecualian:
1. **Pagination:** Setiap tabel wajib menampilkan pagination jika total data `> 5` baris dan menyediakan pilihan jumlah baris yang ditampilkan per halaman (`5`, `10`, `25`, `50`).
2. **Feedback Alert (`SweetAlert2`):** Setiap aksi mutasi (`Login`, `Checkout`, `Tambah`, `Ubah`, `Hapus`, `Restok`, `Edit Profile`) wajib memberi umpan balik alert jelas (`Berhasil!` / `Gagal!` + alasan error spesifik).
3. **Loading / Loader State:** Setiap proses asinkron (`GET`, `POST`, `PUT`, `DELETE`) yang sedang menunggu respons wajib menampilkan loading state (skeleton loader pada tabel/kartu atau spinner pada tombol submit agar mencegah *double-click*).
4. **Validasi Input & Disabled Buttons:** Input tidak valid wajib menampilkan pesan error spesifik di bawah field terkait. Tombol submit wajib `disabled` jika form belum valid/lengkap.
5. **Dual Empty States (Berbeda secara Semantik):**
   - **Data Masih Kosong (0 record di DB):** Tampilkan ilustrasi + pesan *"Data masih kosong"* + CTA tambah data jika relevan.
   - **Pencarian/Filter Tidak Cocok:** Tampilkan pesan *"Data yang dicari tidak ada"* + tombol *"Reset Filter / Pencarian"*.
6. **Overflow & Tooltip:** Setiap teks daftar panjang di sel tabel (`Nama Barang`, `Daftar Cabang`) wajib dibatasi (`max-width` + `line-clamp-1` / `truncate` dengan `...`) dan dilengkapi **Tooltip** untuk melihat teks penuh.
7. **Interactive Column Sorting:** Kolom tabel yang mendukung pengurutan wajib bisa diklik langsung pada header kolomnya dan menampilkan indikator visual (ikon panah atas/bawah aktif/netral).
