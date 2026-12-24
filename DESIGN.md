# Design System: UCHI Parfume (POS & Inventory Workspace)

> **Design Calibration Profile:** Density `6/10` (Daily Operational Balanced) · Variance `3/10` (Predictable Operational Clarity) · Motion `4/10` (Crisp CSS + Tactile Micro-Feedback)  
> **Primary Viewport Target:** Tablet Landscape (`1366 x 1024 px`) for store cashiers & Desktop (`>= 1280 px`) for warehouse/admin, with full responsive collapse below `768 px`.

---

## 1. Visual Theme & Atmosphere

A crisp, daylight-bright **retail operational workspace** built for speed, legibility, and zero-ambiguity touch accuracy. Designed first for non-technical store cashiers operating on store tablets and warehouse admins managing multi-branch perfume stock.

The atmosphere is **clinical retail precision** — high-contrast cobalt blue anchors every primary action and active navigation state against pure white surfaces and cool alabaster canvas panels. Every card, table row, and stepper button prioritizes fast thumb/pointer scanning over decorative flair: clear visual separation, generous `44px+` touch targets, explicit stock units (`ml` vs `botol`), and unmistakable status feedback.

---

## 2. Color Palette & Roles

Extracted and normalized directly from the existing `Uchi Parfume Project` design while eliminating pure black (`#000000`) and harsh glows:

### Neutral Surfaces & Ink
- **Alabaster Canvas** (`#F9FAFB`) — Main app viewport background behind cards and tables; provides soft separation without gray muddiness.
- **Pure Surface** (`#FFFFFF`) — Elevated workspace cards, sidebar rail, top bar, data tables, and checkout modals.
- **Deep Midnight Ink** (`#192434`) — Primary headings, product titles, prices, and modal titles (replaces pure `#000000` for comfortable contrast).
- **Charcoal Slate** (`#253346` / `#414D5D`) — Body text, table cell values, and form labels.
- **Muted Slate** (`#5B6676` / `#76818F`) — Inactive sidebar items, placeholder hints, helper text, and timestamps.
- **Disabled Silver** (`#A9B1BC` / `#C4CAD4`) — Disabled button fills (`#C4CAD4` / `#BACFFC` muted state), inactive borders, and unavailable controls.
- **Hairline Border** (`#DCDFE5`) — 1px structural borders on product cards, inputs, table cells, and sidebar divider.

### Brand & Semantic Accents (Single Brand Hue Rule)
- **Uchi Cobalt** (`#18469E`) — Primary brand color and sole action accent. Used for primary CTAs (`Masuk`, `Checkout`, `+ Tambah Karyawan`, `Cetak Nota`, `Restok`), active icons, and focus rings.
- **Cobalt Tint** (`#E6EFFE`) — Soft background fill for the active sidebar navigation item and subtle interactive hover washes.
- **Periwinkle Header** (`#BACFFC`) — Table `<thead>` background fill (`#BACFFC` with `#192434` bold text for >= 8:1 contrast), active stepper/badge tints, and disabled brand button tint.
- **Login Hero Wash** (Gradient `#AFC7FA` → `#3062D4`, restricted solely to the split-screen Auth left panel, never on app cards or headings).
- **Signal Crimson** (`#EA1C24`) — Required field asterisks (`*`), `Batalkan` / `Batal` actions, destructive delete buttons/modals, and `Habis` / `Perlu Restok` high-alert badges.
- **Crimson Blush** (`#FEECEE`) — Soft background wash for validation error banners and out-of-stock/alert tags.
- **Mint Verified** (`#EAFEF4` surface with `#15803D` text) — `Berhasil!` SweetAlert2 confirmation indicators and `Selesai` (restock resolved) status pills.
- **Amber Caution** (`#FEF3C7` surface with `#B45309` text) — Low-stock warning threshold indicator (`Menipis`) before reaching zero.

---

## 3. Typography Rules

- **Display & Headings (`Poppins`):**
  - Page Header Titles: `24px`, `Bold (700)`, `#192434`, tight tracking (`-0.02em`).
  - Auth Hero Title / Brand Mark (`UCHI PERFUME`): `20px`–`40px`, `Bold (700)`, `#192434`.
  - Section & Modal Titles (`Detail Pesanan`, `Rangkuman Pesanan`, `Informasi Produk`): `18px`–`20px`, `SemiBold (600)`–`Bold (700)`, `#192434`.
- **Body, Tables & Forms (`Roboto`):**
  - Card Product Title & Primary Input Text: `14px`–`16px`, `Medium (500)`–`SemiBold (600)`, `#192434`.
  - Table Cells, Labels, & Sidebar Nav Items: `14px` (`0.875rem`), `Regular (400)`–`Medium (500)`, `#414D5D`.
  - Metadata, Stock Counters (`Tersedia 1000 ml`), Pagination Summary (`Menampilkan 5 dari 200`): `12px`–`14px`, `Regular (400)`–`Medium (500)`, `#5B6676`.
- **Tabular & Monospace Data (`JetBrains Mono` or `Roboto` with `font-variant-numeric: tabular-nums`):**
  - Mandatory for Order IDs (`KU1409020104`), Rupiah prices (`Rp 25.000`), timestamps (`MM/DD/YY, HH:mm`), and stock quantities (`100ml`, `200ml`, `250ml`) so columns align vertically without jitter.
- **Bans:** Never use `Inter` or generic serifs (`Times New Roman`, `Georgia`). Never use italic text on operational UI labels. Minimum body/badge font size `12px` (never `< 11px`).

---

## 4. Component Stylings

### 4.1 Buttons & Touch Controls
- **Minimum Touch Target:** `44px` height (`52px` on Login submit, `44px`–`48px` on `Checkout`, `40px`–`44px` on toolbar buttons).
- **Corner Radius:** `8px` (`0.5rem`) on standard/toolbar buttons; `4px`–`8px` on compact icon controls; circular (`9999px`) on POS `-` / `+` stepper buttons (`32px–36px` hit area padded to `44px`).
- **States:**
  - *Primary (`#18469E`, white text):* Crisp flat fill, subtle `-1px` tactile press (`active:scale-[0.98]`), darkened `#12367C` on hover, **no outer glow shadow**.
  - *Outline Secondary (`#FFFFFF` fill, `1px solid #18469E`, `#18469E` text):* Used for `Restok Produk`, `Cetak Nota`, `Batal` secondary actions.
  - *Destructive (`#EA1C24`, white text or ghost red):* Used for `Batal` inside confirmation modals and `Hapus` actions.
  - *Disabled (`#C4CAD4` or `#BACFFC` muted fill, `#FFFFFF` text):* Cursor `not-allowed`, zero pointer lift.

### 4.2 Navigation Shell (Sidebar + Topbar)
- **Collapsible Sidebar:** Expanded width `272px` (`12px` horizontal padding, `32px` top padding); collapsed icon-rail width `72px` toggled by bottom `Geser` control (`46px` height, top hairline `#18469E` divider).
- **Nav Item:** Height `44px`, radius `8px`, icon `20px` + label `14px`. Active item uses `#E6EFFE` fill + `#18469E` text/icon + crisp `2px` `#18469E` left or perimeter indicator.
- **Notification Badge:** Inline pill `(5)` in `#EA1C24` / `#FEECEE` next to `Notifikasi` in sidebar + bell icon button (`44x44px`, `1px solid #DCDFE5`, `8px` radius) in top navbar.
- **Top Navbar:** Height `97px` (desktop/tablet), `#FFFFFF` surface with `1px solid #DCDFE5` bottom hairline, page title on the left, notification bell & user avatar dropdown on the right.

### 4.3 Cards (POS Product & Cabang Cards)
- **Product Card (POS & Cabang Daftar Produk):**
  - Pure white `#FFFFFF` surface, `8px`–`12px` corner radius, `1px solid #DCDFE5` border.
  - Selected in Cart state: `2px solid #18469E` border + soft `#18469E` circular quantity badge (`28px–32px`) anchored top-right inside image box.
  - Clean 3-tier hierarchy below square/4:3 product photo: `Nama Produk` (truncate 1 line + tooltip) → `Harga Jual` (Bold `#192434`) → `Tersedia X ml / botol` (`#5B6676`).
  - Zero-stock state: `0.55` card opacity + crisp `Stok Habis` tag (`#FEECEE` / `#EA1C24`), non-clickable.
- **Cabang Card:** Photo thumbnail, Branch Name (`18px` SemiBold), Location address (`14px` `#5B6676`, max 2 lines), `Terakhir diubah` timestamp metadata.

### 4.4 Data Tables & Pagination
- **Structure:** Rounded outer frame (`8px`), `1px solid #DCDFE5` cell gridlines, `<thead>` fill `#BACFFC` with `#192434` SemiBold headers (`48px` height).
- **Interactive Sorting:** Sortable column headers (`Tanggal`, `Total Harga`, `Total Stok`, `Minimum Stok`, `Terakhir Diubah`) display dual-chevron indicators (`#76818F` neutral, `#18469E` active direction).
- **Long Text Cell Rule:** Apply `max-width` + single-line ellipsis (`line-clamp-1`) on `Nama Barang` and multi-cabang lists, paired with hover/focus **Tooltip** (`#192434` bg, `#FFFFFF` text, `6px` radius).
- **Pagination Bar:** Automatically rendered at table footer when total records `> 5`. Left: `"Menampilkan 1–5 dari 200"` + Page-size selector (`5 / 10 / 25 / 50`). Right: `< [1] [2] ... >` controls (`36px–40px` hit target).

### 4.5 Forms, Inputs, Modals & Alerts
- **Inputs & `react-select` Comboboxes:** Height `44px`, `8px` radius, `1px solid #A9B1BC` default border, `2px solid #18469E` focus border. **Labels always sit above inputs** (`14px` SemiBold `#192434` + `#EA1C24` `*` for required); validation errors sit directly below (`12px` `#EA1C24`). Never use floating placeholder-only labels.
- **Modals / Dialogs:** Centered white surface (`12px`–`16px` radius), backdrop `rgba(25, 36, 52, 0.45)`, clear header with icon + title + action pair (`Batal` red, `Simpan` / `Cetak Nota` cobalt blue). Closeable via `Escape` key and explicit cancel button.
- **Feedback Alerts (`SweetAlert2`):** Consistent centered alert for `Berhasil!`, `Gagal!`, and destructive delete confirmations (`Hapus` vs `Batal`).
- **Loaders & Empty States:**
  - *Loading:* Rectangular skeletal shimmer matching exact table row / product card dimensions (plus inline button spinner during mutations).
  - *Empty Database State:* Clean vector icon + *"Data masih kosong"* + primary action button if creatable.
  - *Empty Search/Filter State:* Distinct icon + *"Data yang dicari tidak ada"* + *"Reset Filter"* outline button.

### 4.6 Thermal Receipt Print Layout (`Cetak Nota`)
- Dedicated `@media print` sheet (`58mm` / `80mm` width, monochrome black-on-white):
  - Top: Monochrome UCHI Parfume Logo + Branch Name & Address.
  - Meta: `ID Order: KUDDMMYYNNJJ`, `Tanggal`, `Kasir` (shows `ADMIN <Name>` if admin).
  - Dashed divider (`1px dashed #192434`), itemized lines (`Qty x Name` | `Subtotal`), dashed divider.
  - Summary: `Subtotal`, optional `Diskon`, optional `Pajak`, bold `TOTAL`.
  - Footer: Scannable barcode/QR of `ID Order` + thank-you note.

---

## 5. Layout Principles

- **Grid Architecture:**
  - Tablet/Desktop Workspace: Fixed/collapsible Sidebar (`272px` or `72px`) + fluid main content area (`calc` avoided via CSS Grid `grid-template-columns: auto 1fr`).
  - POS Split View: `grid-template-columns: 1fr 340px` (`24px` gap) with 3-column product card grid (`repeat(3, minmax(0, 1fr))`, `16px`–`20px` gap) on `1366px` Tablet Landscape.
  - Login Split View: `grid-template-columns: 1fr 1fr` (`50%` brand hero panel / `50%` centered form column).
- **Spacing Scale (Strict 4px Grid):** All gaps, paddings, and margins use multiples of `4px` (`8px`, `12px`, `16px`, `20px`, `24px`, `32px`). Content container padding: `24px`–`32px`.
- **Responsive Collapse (`< 768px`):**
  - Sidebar converts to slide-over drawer triggered from mobile header.
  - POS right-side `Detail Pesanan` panel stacks into a sticky bottom summary bar + expandable cart sheet so cashiers never scroll horizontally.
  - Multi-column forms and split Auth layout collapse strictly to 1 column (`min-h-[100dvh]`, zero horizontal overflow).

---

## 6. Motion & Interaction

- **Physics & Transitions:** Tactile `150ms–200ms cubic-bezier(0.22, 1, 0.36, 1)` for sidebar collapse (`272px ↔ 72px`), modal fade/scale (`0.96 → 1`), and dropdown expansion.
- **Hardware Acceleration:** Animate exclusively via `transform` and `opacity`. Respect `prefers-reduced-motion: reduce` by disabling non-essential transitions.
- **Immediate Tactile Feedback:** POS product card tap immediately updates cart badge count and stepper total without waiting for round-trip network latency; network calls happen only on explicit `Checkout` / `Simpan` / `Restok`.

---

## 7. Anti-Patterns (Banned)

- **NO pure black (`#000000`)** anywhere in CSS or FigCraft fills — always use `#192434`.
- **NO purple/neon AI aesthetics** or glowing outer box shadows (`0 0 20px rgba(...)`).
- **NO emoji icons** (`🔥`, `📦`, `👤`) in UI buttons, nav items, or headings — use crisp line icons (`Lucide` / SVG strokes matching `1.75px` weight).
- **NO `Inter` or generic serif fonts** (`Georgia`, `Times New Roman`).
- **NO overlapping text/badges over content text** — cart counter badges sit cleanly inside the top-right image corner with safe inset.
- **NO dead buttons or silent mutations** — disabled state with clear explanation when invalid, loader when pending, SweetAlert2 feedback when finished.
- **NO silent truncation** — every clamped cell (`...`) must expose full content via Tooltip or Detail modal.
- **NO Admin accounts exposed** in the `Karyawan` management table.
