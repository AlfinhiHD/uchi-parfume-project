# Panduan Migrasi Figma ke FigCraft — UCHI Parfume Project

Dokumen ini mencatat status aset desain **UCHI Parfume** (`erpydGPXywzH4qRVl4t5Ep`), proses migrasi dari Figma ke **FigCraft**, serta penyelarasan terhadap [SPEC.md](SPEC.md) dan [DESIGN.md](DESIGN.md).

---

## 1. Status Aset Desain Saat Ini (Final Master)

Di folder `design/` kini tersedia 4 file desain dengan peran masing-masing:

| File | Status | Keterangan |
| --- | --- | --- |
| **`design/Uchi Parfume Project - Master.figcraft`** | **Canonical Master** | Gabungan import penuh `.fig` asli (`5` halaman: `🎇Cover`, `🚧Design System`, `🧩Lo-Fi`, `🎨Hi-Fi`, `🕹Prototype`, `55` gambar tertanam, `15` flow) + `4` layar Hi-Fi pelengkap + perbaikan typo & format `ID Pesanan`. |
| `design/archive/Uchi Parfume Project (Copy).fig` | Sumber Asli Figma | File export lokal `.fig` penuh dari Figma (`91.507` layer, `55` embedded images). Disimpan utuh sebagai arsip sumber. |
| `design/archive/Uchi Parfume Project - Complete.figcraft` | Referensi Pelengkap | File FigCraft sebelumnya yang berisi `16` design variables + halaman `Design System` & `Hi-Fi Missing Screens`. |
| `design/archive/Uchi Parfume Project.figcraft` | Arsip Parsial Awal | Hasil import parsial awal (130 frame `Prototype` tanpa gambar tertanam). |

---

## 2. Penyempurnaan yang Diterapkan di `Uchi Parfume Project - Master.figcraft`

1. **Penambahan 4 Layar Hi-Fi yang Belum Ada di Figma Asli (ditempatkan pada halaman `🎨Hi-Fi`):**
   - `Dashboard - Admin - Tablet` (KPI Omzet, Total Transaksi, 5 Produk Terlaris, Alert Stok Real-time)
   - `Riwayat - Penjualan (Admin Multi-Cabang) - Tablet` (dengan kolom & filter `Lokasi` cabang + tooltip `Nama Barang`)
   - `POS - Nota Pembelian (Thermal Receipt) - Tablet` (layout struk thermal `58mm/80mm` dengan ID Order `KUDDMMYYNNJJ` & barcode)
   - `Profile - Edit Mandiri Modal - Tablet` (edit nama, email, & ganti kata sandi)
2. **Perbaikan Inkonsistensi & Typo Bawaan Figma:**
   - `Color Palette` (`🚧Design System`): label swatch `Primary (pr)` `#18469E` yang tertulis `#FB8185` diperbaiki menjadi `#18469E`.
   - `Gudang - Tambah Produk - Produk Botol` (`🎨Hi-Fi`): breadcrumb `Gudang > Produk Liter > Tambah Produk` diperbaiki menjadi `Gudang > Produk Botol > Tambah Produk`.
   - `Restok Gudang` (`🎨Hi-Fi`): teks modal sukses diperbaiki menjadi `"Restok Gudang Berhasil Dilakukan"`, serta kolom tabel staging `Harga Jual` yang berisi tanggal `25/09/2024` diperbaiki menjadi `"Rp 50.000"`.
   - `Riwayat Restok - Detail Pop Up` (`🎨Hi-Fi`): penomoran berulang `1.` diperbaiki menjadi `1.`–`4.`, dan teks `Catatan` `Lorem ipsum dolor sit amet` diperbaiki menjadi `"Restok rutin dari supplier pusat"`.
   - `Summary Order` (`🎨Hi-Fi` & `🕹Prototype`): `ID Pesanan` `0001` diseragamkan ke format spesifikasi `KU1805240103`.

---

## 3. Catatan Migrasi Ulang dari Figma (Referensi)

Jika di masa depan ada pembaruan dari Figma (`erpydGPXywzH4qRVl4t5Ep`):
1. Di Figma, buka file → **File → Save local copy…** (`.fig`) — ini mempertahankan gambar tertanam, 5 halaman, dan gaya teks (`Poppins`, `Roboto`) jauh lebih utuh dibanding copy-paste parsial.
2. Buka di FigCraft lewat **File → Open** / **File → Import** (`file.import`, gunakan `higherFigLimits: true` bila file besar), lalu simpan ke `.figcraft`.
