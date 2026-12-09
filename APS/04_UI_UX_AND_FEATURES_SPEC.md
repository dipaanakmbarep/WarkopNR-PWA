# SPESIFIKASI UI/UX, DESIGN SYSTEM & FITUR PER HALAMAN (`04`)

Dokumen ini menjadi acuan desain visual, token CSS, pola komponen interaktif, struktur navigasi final, serta perilaku lengkap setiap rute pada **Warkop NR POS PWA**.

---

## 1. Design System & Token CSS (`src/app/globals.css`)

### A. Palet Warna Global: Classic Brown Web (`#DEB887` & `#FFFFFF`)
| Token / Elemen | Nilai Warna | Keterangan Penggunaan |
| :--- | :--- | :--- |
| `--background` | `#FDFBF7` | Latar utama halaman putih hangat dengan radial ambient glow lembut `#DEB887` (opacity 15–25%) & `#8B5E34` (opacity 8–10%) |
| `--surface` | `rgba(255, 255, 255, 0.88)` | Permukaan card, panel, header, dan sidebar glassmorphism (`backdrop-filter: blur(16px–22px)`) |
| `--primary` | `#8B5E34` | Warna aksi primer (tombol utama, highlight tab aktif, aksen brand, `theme_color` manifest & viewport). Hover `#6F4824`, Active `#5C3C1D` |
| `--burlywood` | `#DEB887` | Aksen klasik border panel, badge, highlight border hover, dan scrollbar |
| `--accent` | `#A67645` | Aksen sekunder coklat hangat |
| Permukaan sekunder | `#FAF6F0` | Latar sub-kartu, pill badge, header modal (`bg-[#FAF6F0]/80`), `background_color` manifest |
| `--text-primary` | `#2C1D11` | Teks utama coklat espresso kontras tinggi (`#3B2616` & `#4A321F` untuk heading/label) |
| `--text-secondary` | `#6B4F35` | Teks deskripsi & subjudul kopi |
| `--text-muted` | `#9A7D60` | Placeholder & label minor taupe |
| `--border` | `rgba(222, 184, 135, 0.50)` | Garis tepi panel dan divider lembut |

### B. Komponen Utilitas CSS & Glassmorphism
- **Cards & Containers:** `.glass-panel`, `.glass-card`, `.glass-card-hover` (lift `-2px` + shadow coklat lembut), `.glass-modal` (`rgba(255,255,255,0.96)`, `blur(24px)`, border `#DEB887`), `.glass-sidebar`, `.glass-header`, `.glass-container`.
- **Form & Buttons:** `.glass-input` (border focus `#8B5E34` + ring `rgba(139, 94, 52, 0.20)`), `.btn-primary`, `.btn-secondary`, `.btn-mint` (varian coklat krem `rgba(222, 184, 135, 0.25)`).
- **Badges:** `.glass-badge`, `.glass-badge-amber`, `.glass-badge-red`, `.glass-badge-cyan`.
- **Tombol Logout Kontras Tegas:**
  - Pada `LogoutButton` (`app-sidebar.js` & `mobile-drawer.js`): `bg-red-50/90 border-red-300 text-red-700 font-semibold` dengan hover `hover:bg-red-600 hover:text-white hover:border-red-600` (ikon mengikuti `text-current`).
  - Pada `MobileBottomNav`: tombol `Keluar` menggunakan `text-red-700` + kotak ikon `bg-red-50 border-red-300` serta hover `hover:bg-red-600 hover:text-white`.

### C. Animasi, Micro-Interactions & Aksesibilitas
- **Transisi Rute (`DashboardShell`):** Pembungkus konten `<div key={pathname} className="animate-route-enter">` menggunakan `@keyframes routeEnter` (`340ms cubic-bezier(0.22, 1, 0.36, 1)`, GPU-accelerated `transform` & `opacity`).
- **Animasi Modal & Drawer:** `.animate-backdrop-in` (`240ms`), `.animate-modal-card` (`280ms cubic-bezier(0.16, 1, 0.3, 1)`), `.drawer-enter`, `.dropdown-enter`, `.stagger-1..4`.
- **Toast Notification (`.glass-toast` & `.animate-toast-in`):** Melayang di kanan atas (`top-20 right-4 z-50`), auto-dismiss **3000ms**, mendukung tipe `success`, `info`, `warning`, dan `error`.
- **Shimmer Skeleton (`.glass-skeleton`):** Gradasi coklat krem (`#F5EBE0` -> `#EBD5B8` -> `#F5EBE0`, `1.6s ease-in-out infinite`) saat memuat data `/rekap`.
- **POS Cart Badge Pop (`.animate-badge-pop`):** Dipicu dengan `key={totalItems}` pada badge jumlah item di `CartPanel` & `CartMobileDrawer` setiap kuantitas keranjang berubah.
- **Custom Scrollbar & Focus Ring:** Scrollbar tipis `6px` berwarna `#DEB887` (hover `#8B5E34`) dan `:focus-visible` ring `2px solid rgba(139, 94, 52, 0.55)`.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` memangkas seluruh durasi animasi/transisi menjadi `0.001ms !important` dan menonaktifkan transformasi.

### D. Gaya Cetak Struk Termal (`@media print`)
- Aturan mutlak: Latar `#ffffff !important`, teks `#000000 !important`, font monospace `11px` (`10px` pada `@media (max-width: 65mm)`), lebar maksimum `80mm` (dan `58mm` di printer 58mm).
- Menyembunyikan `.no-print`, `aside`, `nav`, `header`, `footer`, `button`, serta me-reset `position: static`, `overflow: visible`, `max-height: none` pada `.fixed` dan `div:has(#receipt-print-area)` agar struk panjang tercetak utuh tanpa terpotong.

---

## 2. Pola Komponen Kunci, Error Boundary & Navigasi

### A. Base `<Modal>` (`src/components/ui/modal.js`)
- Dirender ke `document.body` via `createPortal(..., document.body)` untuk menghindari bug stacking context akibat `backdrop-filter` atau `transform`.
- Menggunakan `useSyncExternalStore` untuk deteksi client hydration tanpa mismatch SSR.
- Mengunci scroll `document.body.style.overflow = "hidden"` selama terbuka, serta menutup modal melalui tombol `Escape` atau klik area backdrop.

### B. `<ToastProvider>` & `useToast()` (`src/components/ui/toast.js`)
- Membungkus seluruh aplikasi terautentikasi di dalam `DashboardShell` (`src/components/layout/dashboard-shell.js`).
- Digunakan untuk feedback: refresh data & auto-swap tanggal di `/rekap`, tambah item ke keranjang di `/pos`, serta simpan/edit/aktifkan/nonaktifkan menu di `/menu`.

### C. Production Error Boundaries (`src/app/error.js` & `src/app/not-found.js`)
- **`src/app/error.js` (`"use client"`):** Menangkap error runtime halaman, mencatatnya ke terminal melalui `logAppError("AppErrorBoundary", error)` di `useEffect`, **tidak pernah mengekspos stack trace atau detail DB internal ke UI**, bertema Coklat Klasik (`#FDFBF7` / `#DEB887` / `#8B5E34`), dan menyediakan tombol **Coba Lagi** (`reset()`) serta **Kembali ke Beranda** (`/`).
- **`src/app/not-found.js` (Server Component):** Halaman 404 bertema Coklat Klasik (`404 · Rute Tidak Tersedia`) dengan tautan **Kembali ke Halaman Utama** (`/`).

### D. Popup Panduan Adaptif Role (`app-header.js` & `help-guide-modal.js`)
- Pada `src/components/layout/app-header.js`, di area kanan header tersedia tombol **`? Panduan`** (`aria-label="Buka Panduan Sistem"`) yang selaras tema Coklat Klasik.
- Mengklik tombol membuka `HelpGuideModal` (`src/components/layout/help-guide-modal.js`, berbasis `<Modal>` Portal) yang menyesuaikan konten sesuai `profile.role`:
  - **Mode `owner`:** Menjelaskan 4 alur menu secara berurutan (`Dashboard (/)`, `Kelola Menu (/menu)`, `Rekap Penjualan (/rekap)`, `Semua Transaksi (/transaksi)`).
  - **Mode `kasir`:** Menjelaskan `Halaman POS (/pos)` (cari/filter kategori, pilih varian & catatan, Tunai hitung kembalian otomatis, QRIS wajib unggah bukti, cetak struk 58mm/80mm) dan `Rekap Penjualan (/rekap)` pribadi.
  - Menyertakan callout **Transaksi Atomik & Integritas Stok** serta footer berisi versi `Warkop NR POS PWA v0.1.0`, badge mode koneksi (`Online Real-Time · Atomic RPC` atau `Hybrid Offline-Sync Aktif`), dan tombol **Mengerti**.

### E. Struktur Navigasi Berdasarkan Role (Seragam Desktop & Mobile)
- **Owner (Tepat 4 menu di `app-sidebar.js`, `mobile-drawer.js`, & `mobile-bottom-nav.js`):**
  1. **Dashboard** (`/`)
  2. **Kelola Menu** (`/menu`) *(label ringkas `Menu` di Bottom Nav)*
  3. **Rekap** (`/rekap`)
  4. **Semua Transaksi** (`/transaksi`) *(label ringkas `Transaksi` di Bottom Nav)*
- **Kasir (Tepat 2 menu di `app-sidebar.js`, `mobile-drawer.js`, & `mobile-bottom-nav.js`):**
  1. **Halaman POS** (`/pos`) — dengan badge `Kasir` *(label ringkas `POS` di Bottom Nav)*
  2. **Rekap** (`/rekap`)
- **Layout Responsif:**
  - Desktop/Tablet (`md+`): Fixed Sidebar kiri `240px` (`AppSidebar`) + Sticky Top Header `68px` (`AppHeader`).
  - Mobile (`<md`): Hamburger drawer (`MobileDrawer`) + Fixed Bottom Navigation (`MobileBottomNav`).

---

## 3. Spesifikasi Lengkap Halaman & Fitur (Per Rute)

### 1. `/login` (`src/app/login/page.js` & `src/components/auth/login-form.js`)
- Kartu login terpusat (`glass-modal`) dengan logo `AppLogo`, badge `Point of Sale`, judul `Warkop NR`.
- Input `email` dan `password` (dilengkapi tombol toggle lihat/sembunyikan password).
- **Banner `?connection=offline`:** Menampilkan kotak status tema Classic Brown (`bg-[#FAF6F0] border-[#DEB887] text-[#5C3C1D]`) *"Koneksi Server Database Terputus"* jika dialihkan oleh proxy saat Docker/DB offline.
- **Error Alert Box:** Menangani `?error=inactive`, `?error=unauthorized`, serta pesan error ramah dari `loginAction`.

### 2. `/` — Dashboard Owner (`src/app/(authenticated)/page.js`)
- **Tanpa Badge Status Operasional Sistem di UI:** Ringkasan status operasional sistem ditampilkan di terminal startup `scripts/dev-hybrid.mjs` dan `npm run docs`.
- Susunan komponen vertikal:
  1. `DashboardHeader`: Sapaan personal, role badge, dan tanggal WIB.
  2. Alert error database jika `getDashboardData()` gagal.
  3. `SummaryCards` (4 Kartu KPI): Total Penjualan (Rp + jumlah trx), Total Transaksi, Tunai, dan Non-Tunai (QRIS).
  4. Jika `totalCount > 0`:
     - `MixedSalesChart`: Grafik SVG responsif kombinasi Bar (omzet) dan Kurva Line (tren).
     - `PaymentComparison`: Progress bar & 2 kartu perbandingan nominal + persentase `tunai` vs `qris`.
     - `RecentTransactions`: Daftar 5 transaksi terakhir (kode, waktu WIB, `profile_id` / kasir, metode bayar, nominal).
  5. Jika `totalCount === 0`: `DashboardEmptyState`.
  6. `SystemSyncInfo`: Kartu informasi arsitektur (PostgreSQL + RLS + Atomic RPC; menampilkan label `Online Real-Time / Atomic RPC Mode` saat `ENABLE_OFFLINE_SYNC === false` atau info IndexedDB saat `true`).

### 3. `/pos` — Halaman POS (`src/app/(authenticated)/pos/page.js` & `src/components/pos/*`)
- Header Halaman POS menampilkan badge `Operator: <display_name>`.
- **Sinkronisasi Katalog Real-Time:** Mendengarkan channel Supabase Realtime `pos-realtime-menus` (`INSERT`/`UPDATE`/`DELETE` pada `menus`), refresh saat tab `visibilitychange`, dan polling berkala saat online.
- **Hidden Offline-Sync UI:** Network/Sync Bar & `<SyncQueueModal>` hanya dirender jika `ENABLE_OFFLINE_SYNC === true`. Saat `false` (default), transaksi berjalan murni online melalui RPC atomik dan tombol bayar nonaktif bila browser offline.
- **Katalog & Filter (`MenuSearch`, `MenuCatalog`, `MenuCard`):** Pencarian nama/deskripsi, filter stok (`Semua`, `Tersedia`, `Habis`), tab 6 kategori resmi (`Minuman Es`, `Kopi`, `Minuman Panas`, `Nasi`, `Mie`, `Snack`).
- **Modal Varian & Catatan (`VariantModal`):** Jika menu punya varian aktif, tampil modal pilihan varian (harga per varian) dan input catatan opsional (maks `150` karakter). Jika single-price, klik kartu langsung masuk keranjang + toast notifikasi.
- **Keranjang Belanja (`CartPanel` desktop & `CartMobileDrawer` mobile):**
  - `effectiveCart` membatasi kuantitas sesuai sisa stok terkini lintas varian.
  - Badge jumlah item memakai `animate-badge-pop`, mendukung edit catatan, `+`/`-` qty, hapus item, dan `Kosongkan`.
- **Checkout (`CheckoutModal`):**
  - Mengikat UUID transaksi (`crypto.randomUUID()`), kode `WNR-...`, dan `transactionTime` per sesi checkout.
  - **Metode Tunai (`tunai`):** Tombol nominal cepat (Uang Pas, pecahan uang), kalkulasi `cash_received` & `change` (kembalian otomatis).
  - **Metode QRIS (`qris`):** Mengirim `p_cash_received: null`, **Wajib Online**, wajib mengunggah foto bukti (`JPG`/`PNG`/`WEBP`, maks `3 MB`, preview via `URL.createObjectURL` + `revokeObjectURL`) ke bucket `qris-proofs/<uid>/<filename>`.
  - Penanganan duplikat `WN022` ramah tanpa crash UI.
- **Struk Termal (`ReceiptModal`):** Menampilkan status lunas (atau status sync saat flag aktif), rincian item + `variant_name_snapshot` + `notes`, total, **Uang Diterima** & **Kembalian** (untuk `tunai`), serta tombol `Cetak Struk` (`58mm`/`80mm`).

### 4. `/rekap` — Rekap Penjualan (`src/app/(authenticated)/rekap/page.js` & `src/components/rekap/rekap-view.js`)
- **Adaptif Berdasarkan Role:**
  - `owner`: *Rekap Penjualan Keseluruhan* (semua kasir).
  - `kasir`: *Rekap Penjualan Anda* (terisolasi server-side `.eq("profile_id", user.id)`, RLS, & RPC `get_sales_recap` `SECURITY INVOKER`).
- **4 Mode Periode & Rentang Tanggal WIB:** Tab **Harian**, **Mingguan**, **Bulanan**, dan **Rentang Tanggal** (`Dari Tanggal` — `Sampai Tanggal` + preset cepat `Hari Ini`, `7 Hari`, `Bulan Ini`) dengan auto-swap + notifikasi toast jika tanggal terbalik.
- **Kontrol Real-Time & Export:** Tombol **Refresh** (`router.refresh()` + indikator `Terakhir diperbarui: HH:mm:ss WIB`), shimmer skeleton (`.glass-skeleton`), tombol **Export PDF**, **Export Excel**, dan **Cetak**.
- **Visualisasi & Rincian:** 4 Kartu KPI, grafik penjualan, proporsi `tunai` vs `qris`, daftar menu terlaris, dan baris transaksi expandable (menampilkan rincian item, varian, catatan, serta `change` untuk pembayaran tunai).

### 5. `/menu` — Kelola Menu (`src/app/(authenticated)/menu/page.js` & `src/components/menu/*`, Owner Only)
- 4 kartu ringkasan (`Semua Menu`, `Menu Aktif (POS)`, `Menu Nonaktif`, `Stok Habis (0)`).
- Filter pencarian teks, status aktif (`Semua Status`, `Aktif`, `Nonaktif`), stok (`Semua Stok`, `Tersedia`, `Habis`), dan 6 kategori resmi.
- **Tambah & Edit Penuh 7 Field (`MenuFormModal`):**
  - Mengklik **Edit Menu** pada kartu mana pun membuka modal terisi penuh data aktual:
    1. **Nama Menu** (`name`, maks 100 char)
    2. **Kategori Menu** (`category` `<select>` dari 6 slug `POS_CATEGORIES`)
    3. **Harga Dasar** (`price`, validasi `>= 0`)
    4. **Stok Tersedia** (`stock`, dapat diedit langsung bilangan bulat `>= 0` selain lewat tombol cepat `+/-`)
    5. **Deskripsi** (`description`, opsional maks 255 char)
    6. **Foto Menu** (`image_path`, preview gambar existing, **Ganti Foto** upload ke bucket publik `menu-images`, atau **Hapus Foto** + pembersihan objek lama di storage & blob preview)
    7. **Status Menu Aktif** (`is_active`)
  - Memperbarui state daftar UI secara instan tanpa reload halaman dan menampilkan Toast sukses.
- **Kontrol Cepat Kartu Menu (`MenuManager`):** Tombol stok cepat `-` / `+` via RPC atomik `admin_adjust_menu_stock`, tombol **Kelola Varian →** (`VariantManagerModal` via `admin_manage_menu_variant`), dan tombol **Nonaktifkan / Aktifkan** (dengan modal konfirmasi *"Nonaktifkan Menu?"*).

### 6. `/transaksi` — Semua Transaksi (`src/app/(authenticated)/transaksi/page.js` & `src/components/transactions/transactions-view.js`, Owner Only)
- Filter **Rentang Tanggal WIB** (`Dari Tanggal` — `Sampai Tanggal`) + preset cepat (`Hari Ini`, `7 Hari`, `Bulan Ini`, `Semua/Reset`) dengan auto-swap & banner penyesuaian tanggal terbalik.
- Pencarian berdasarkan kode transaksi atau nama kasir (`profiles:profile_id`), serta filter metode (`Semua`, `Tunai`, `QRIS`).
- Modal detail transaksi (`Modal`) menampilkan waktu WIB, nama kasir, rincian item + `variant_name_snapshot` + `notes` + subtotal, blok **Uang Diterima** & **Kembalian** khusus metode `tunai`, dan **Lightbox Bukti QRIS** (Signed URL 5 menit dari bucket `qris-proofs`, zoom `1x`, `1.5x`, `2x`).
