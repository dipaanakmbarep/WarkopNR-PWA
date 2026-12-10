# Dokumentasi Sistem Kasir Digital — Warkop NR POS

> **Versi Dokumen:** 1.1 (Final ACC — Online-Ready Edition)  
> **Proyek:** Sistem Point of Sale & Manajemen Operasional Warung Kopi Nikmat Rasa (Warkop NR)  
> **Lingkup:** Aplikasi Web Kasir Real-Time & Dashboard Manajemen Berbasis Next.js 16 dan Supabase PostgreSQL 17

---

## 1. Tujuan Projek

### 1.1 Latar Belakang Masalah
Operasional harian di **Warung Kopi Nikmat Rasa (Warkop NR)** sebelumnya menghadapi beberapa kendala klasik akibat pencatatan manual dan alat hitung terpisah:
1. **Risiko Kesalahan Hitung Kembalian & Tagihan:** Saat jam ramai, kasir rentan salah menjumlahkan harga varian menu maupun menghitung kembalian uang tunai.
2. **Stok Menu Tidak Terpantau Secara Akurat:** Stok produk sering tidak sinkron dengan penjualan aktual karena pengurangan stok dilakukan terpisah atau terlambat dicatat.
3. **Bukti Pembayaran QRIS Mudah Tercecer:** Pelanggan yang membayar via QRIS membutuhkan verifikasi bukti transfer yang tersimpan aman dan mudah diaudit pemilik usaha tanpa tercampur galeri ponsel pribadi.
4. **Rekapitulasi Penjualan Memakan Waktu:** Penyusunan laporan omzet harian, mingguan, bulanan, maupun pemilihan rentang tanggal harus direkap manual satu per satu.
5. **Pemisahan Hak Akses Operasional:** Kasir hanya perlu fokus melayani transaksi dan meninjau rekap shift pribadinya, sementara Owner membutuhkan kendali penuh atas katalog menu, stok, seluruh riwayat transaksi, dan rekap global.

### 1.2 Tujuan Pembangunan Sistem
Sistem **Warkop NR POS** dibangun sebagai aplikasi web kasir dan manajemen terpusat yang berjalan *real-time* dan langsung terhubung ke server database dengan tujuan:
- Menyediakan antarmuka kasir cepat dan intuitif yang langsung menghitung total tagihan, varian produk, catatan pesanan, serta kembalian tunai otomatis.
- Menjaga keakuratan stok fisik dan integritas transaksi melalui pemrosesan atomik di sisi database (setiap transaksi sukses langsung memotong stok menu terkait dalam satu transaksi database).
- Mewajibkan unggahan foto bukti transfer pada setiap transaksi QRIS ke penyimpanan privat terenkripsi agar mudah diaudit Owner.
- Menyajikan dashboard ringkasan omzet, grafik tren penjualan, filter rentang tanggal zona WIB (*Asia/Jakarta*), serta ekspor laporan siap pakai berformat **PDF** dan **Excel (`.xlsx`)**.
- Memberikan pengalaman visual yang bersih, nyaman di mata, dan responsif untuk proyektor, layar kasir desktop/tablet, maupun perangkat seluler dengan tema **Coklat Klasik (`#DEB887` & `#FFFFFF`)**.

### 1.3 Manfaat Operasional

| Pihak | Manfaat Utama |
| :--- | :--- |
| **Owner (Pemilik)** | Memantau omzet total, perbandingan Tunai vs QRIS, grafik penjualan, mengelola 7 atribut produk beserta varian & stok cepat `+/-`, mengaudit seluruh riwayat transaksi + foto bukti QRIS, serta mengunduh laporan PDF & Excel dalam hitungan detik. |
| **Kasir** | Melayani pesanan cepat lewat katalog 6 kategori dan pencarian instan, memilih varian & catatan pelanggan, menerima perhitungan kembalian tunai otomatis, mengunggah bukti QRIS dengan aman, mencetak struk thermal 58mm/80mm, serta meninjau rekap shift pribadi. |
| **Pelanggan** | Mendapatkan pelayanan kasir yang lebih cepat, perhitungan harga transparan, catatan pesanan sesuai permintaan, dan struk transaksi resmi yang rapi. |

---

## 2. Teknologi / Tech Stack & Kegunaannya

Aplikasi Warkop NR POS dikembangkan dengan stack web modern berbasis JavaScript murni (ES2024 / JSX, tanpa TypeScript) agar ringan, cepat dibangun, dan mudah dipelihara.

| Teknologi / Pustaka | Versi Aktual | Kegunaan Spesifik di Proyek Warkop NR POS |
| :--- | :--- | :--- |
| **Next.js (App Router + Turbopack)** | `16.4.6` | Kerangka kerja utama full-stack React yang menangani routing berbasis folder (`src/app/`), Server Components, Server Actions, Proxy autentikasi (`src/proxy.js`), rendering dinamis, serta header keamanan HTTP. |
| **React & React DOM** | `19.3.0` | Pustaka UI deklaratif untuk membangun antarmuka interaktif (terminal kasir POS, manajemen menu, modal portal, grafik interaktif, dan form state `useActionState`). |
| **Tailwind CSS & `@tailwindcss/turbopack`** | `4.3.3` | Framework CSS *utility-first* untuk menata tata letak responsif dan tema Coklat Klasik (`#DEB887` & `#FFFFFF`), dikombinasikan dengan token animasi CSS GPU-accelerated di `src/app/globals.css`. |
| **JavaScript (ES2024 / JSX)** | Native Runtime | Bahasa pemrograman tunggal yang digunakan secara konsisten di seluruh kode frontend, Server Actions, services, dan skrip pendukung proyek. |
| **Supabase (`@supabase/supabase-js` & `@supabase/ssr`)** | `2.119.0` / `0.12.7` | Platform backend terpadu berbasis PostgreSQL 17 untuk autentikasi JWT berbasis cookie SSR, otorisasi **Row Level Security (RLS)**, pemanggilan Stored Procedure/RPC atomik, Realtime pembaruan stok menu, dan Storage objek gambar. |
| **PostgreSQL** | `17` (via Supabase) | Mesin database relasional utama yang menjamin integritas finansial melalui *CHECK constraint*, *GENERATED column*, *Row-Level Locking (`FOR UPDATE`)*, dan empat RPC bisnis inti. |
| **Docker** | Runtime Kontainer Lokal | Digunakan saat fase pengembangan lokal untuk menjalankan container stack database PostgreSQL 17, Supabase Auth, dan Storage API secara terisolasi sehingga lingkungan pengembang identik dengan produksi. |
| **jsPDF & jspdf-autotable** | `4.2.1` / `5.0.9` | Menghasilkan dokumen laporan **PDF ukuran A4** siap cetak di halaman `/rekap`, lengkap dengan header Warkop NR, ringkasan KPI, rincian harian, 5 menu terlaris, dan tabel seluruh transaksi. |
| **SheetJS (`xlsx`)** | `0.18.5` | Mengekspor data rekap penjualan menjadi berkas **Microsoft Excel (`.xlsx`)** dengan 3 worksheet otomatis: *Ringkasan*, *Detail Transaksi*, dan *Detail Item*. |
| **Vitest & Testing Library** | `5.1.0` / `16.3.3` | Runner pengujian unit berkecepatan tinggi dengan lingkungan `jsdom` untuk memvalidasi logika keranjang POS, varian, validasi form autentikasi, aturan manajemen menu, dan validasi transaksi. |
| **Playwright** | `1.65.1` | Pengujian End-to-End (E2E) lintas peramban yang menguji alur nyata login, RBAC Owner vs Kasir, CRUD menu, checkout Tunai/QRIS, struk, audit visual, dan bebas galat hidrasi. |
| **ESLint (`eslint-config-next`)** | `9` / `16.4.6` | Auditor kualitas kode statis dan aturan React/Next.js agar codebase bebas bug sintaks, hook tidak aman, atau pola terlarang (wajib 0 error & 0 warning). |
| **Knip** | `6.45.1` | Pendeteksi berkas, ekspor fungsi, dan paket dependency yang tidak terpakai agar proyek selalu bersih dari *dead code*. |
| **Dependency Cruiser** | `18.7.2` | Pemeriksa graf dependensi folder `src/` guna memastikan 0 *circular dependency* (ketergantungan melingkar) antarlapisan arsitektur. |

---

## 3. Arsitektur Database Lengkap

Database PostgreSQL pada Warkop NR POS dirancang mengikuti prinsip integritas data ketat (*Defense-in-Depth*) yang dikelola melalui skema kanonikal di `supabase/migrations/20261203000000_canonical_warkopnr_schema.sql`.

### 3.1 Diagram Hubungan Entitas (ERD)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (trigger on_auth_user_created)"
    PROFILES ||--o{ TRANSACTIONS : "1:N (profile_id)"
    MENUS ||--o{ MENU_VARIANTS : "1:N (menu_id)"
    TRANSACTIONS ||--|{ TRANSACTION_ITEMS : "1:N (transaction_id)"
    MENUS ||--o{ TRANSACTION_ITEMS : "1:N (menu_id)"
    MENU_VARIANTS ||--o{ TRANSACTION_ITEMS : "1:N opsional (variant_id)"

    AUTH_USERS {
        uuid id PK
        varchar email UK
        varchar encrypted_password
        timestamptz created_at
    }

    PROFILES {
        uuid id PK, FK
        varchar display_name
        app_role role
        boolean is_active
    }

    MENUS {
        uuid id PK
        varchar name
        varchar category
        numeric price
        int stock
        varchar image_path
        boolean is_active
        text description
    }

    MENU_VARIANTS {
        uuid id PK
        uuid menu_id FK
        varchar name
        numeric price
        boolean is_active
    }

    TRANSACTIONS {
        uuid id PK
        uuid profile_id FK
        varchar transaction_code UK
        timestamptz transaction_time
        numeric total_amount
        payment_method payment_method
        numeric cash_received
        numeric change
        varchar qris_image_path
    }

    TRANSACTION_ITEMS {
        uuid id PK
        uuid transaction_id FK
        uuid menu_id FK
        uuid variant_id FK
        varchar menu_name_snapshot
        varchar variant_name_snapshot
        numeric unit_price
        int quantity
        numeric subtotal "GENERATED STORED"
        text notes
    }
```

### 3.2 Tipe Data Kustom (ENUM)

| Nama ENUM | Nilai Valid | Kegunaan Bisnis |
| :--- | :--- | :--- |
| `public.app_role` | `'owner'`, `'kasir'` | Membedakan hak akses penuh pemilik usaha (`owner`) dan hak operasional terminal kasir (`kasir`). |
| `public.payment_method` | `'tunai'`, `'qris'` | Membatasi metode pembayaran resmi hanya pada Tunai (`tunai`) atau QRIS (`qris`). |

### 3.3 Rincian Tabel & Atribut

#### 1. `auth.users` (Dikelola Native oleh Supabase Auth)
- **Atribut inti:** `id` (`UUID PK`), `email` (`VARCHAR(255) UNIQUE`), `encrypted_password` (`VARCHAR(255)`), `created_at` (`TIMESTAMPTZ`).
- **Kegunaan:** Menyimpan kredensial login terenkripsi serta menerbitkan JWT sesi untuk autentikasi pengguna.

#### 2. `public.profiles`
| Kolom | Tipe Data | Constraint | Kegunaan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `FK -> auth.users(id) ON DELETE CASCADE` | Identitas unik pengguna yang terhubung 1:1 dengan akun login. |
| `display_name` | `VARCHAR(100)` | `NOT NULL DEFAULT ''` | Nama tampilan operator/kasir pada header, struk, dan riwayat transaksi. |
| `role` | `public.app_role` | `NOT NULL DEFAULT 'kasir'` | Peran operasional (`owner` atau `kasir`). |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Penanda status aktif akun; akun nonaktif ditolak saat login dan checkout. |

#### 3. `public.menus`
| Kolom | Tipe Data | Constraint | Kegunaan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identitas unik setiap produk/menu warkop. |
| `name` | `VARCHAR(100)` | `NOT NULL`, `CHECK (length(btrim(name)) > 0)` | Nama hidangan/minuman resmi. |
| `category` | `VARCHAR(50)` | `NOT NULL`, `CHECK (length(btrim(category)) > 0)` | Slug kategori resmi (`minuman_es`, `kopi`, `minuman_panas`, `nasi`, `mie`, `snack`). |
| `price` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (price >= 0)` | Harga dasar produk (atau harga acuan bila tidak memakai varian). |
| `stock` | `INT` | `NOT NULL DEFAULT 0`, `CHECK (stock >= 0)` | Jumlah stok fisik tersedia; otomatis berkurang saat checkout. |
| `image_path` | `VARCHAR(255)` | `DEFAULT NULL` | Path foto produk di bucket publik `menu-images`. |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Menentukan apakah menu tampil di terminal POS kasir. |
| `description` | `TEXT` | `DEFAULT NULL` | Keterangan singkat produk atau racikan menu. |

#### 4. `public.menu_variants`
| Kolom | Tipe Data | Constraint | Kegunaan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identitas unik varian produk. |
| `menu_id` | `UUID` | `NOT NULL`, `FK -> menus(id) ON DELETE RESTRICT` | Referensi ke menu induk. |
| `name` | `VARCHAR(100)` | `NOT NULL`, `CHECK (length(btrim(name)) > 0)` | Nama varian (misal *Panas*, *Es*, *Origial*, *Susu*, *Pedas*) dengan indeks unik case-insensitive per `menu_id`. |
| `price` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (price > 0 AND price <= 9999999999.99)` | Harga resmi khusus varian terkait. |
| `is_active` | `BOOLEAN` | `NOT NULL DEFAULT TRUE` | Mengaktifkan/menonaktifkan pilihan varian di POS tanpa merusak riwayat lama. |

#### 5. `public.transactions`
| Kolom | Tipe Data | Constraint | Kegunaan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identitas unik transaksi untuk kontrol idempotensi. |
| `profile_id` | `UUID` | `NOT NULL`, `FK -> profiles(id) ON DELETE RESTRICT` | Identitas kasir/owner pembuat transaksi. |
| `transaction_code` | `VARCHAR(50)` | `NOT NULL UNIQUE`, tidak boleh kosong | Kode struk unik (misal `TRX-YYYYMMDDHH24MISS-XXXX`). |
| `transaction_time` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` | Waktu pencatatan transaksi berzona waktu lengkap. |
| `total_amount` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (total_amount >= 0)` | Total nominal belanja yang dihitung/divalidasi server. |
| `payment_method` | `public.payment_method` | `NOT NULL` | Metode pembayaran (`tunai` atau `qris`). |
| `cash_received` | `NUMERIC(12,2)` | `DEFAULT NULL` | Uang tunai diterima (`NULL` jika QRIS; `>= total_amount` jika Tunai). |
| `change` | `NUMERIC(12,2)` | `DEFAULT NULL` | Kembalian tunai (`cash_received - total_amount` untuk Tunai; `NULL` jika QRIS). |
| `qris_image_path` | `VARCHAR(255)` | `DEFAULT NULL` | Path foto bukti transfer pada bucket privat `qris-proofs` (wajib terisi untuk QRIS, wajib `NULL` untuk Tunai). |

#### 6. `public.transaction_items`
| Kolom | Tipe Data | Constraint | Kegunaan |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Identitas unik baris item transaksi. |
| `transaction_id` | `UUID` | `NOT NULL`, `FK -> transactions(id) ON DELETE RESTRICT` | Menghubungkan item ke header struk transaksi. |
| `menu_id` | `UUID` | `NOT NULL`, `FK -> menus(id) ON DELETE RESTRICT` | Referensi produk menu yang terjual. |
| `variant_id` | `UUID` | `DEFAULT NULL`, `FK -> menu_variants(id) ON DELETE RESTRICT` | Referensi varian yang dipilih (opsional jika menu tanpa varian). |
| `menu_name_snapshot` | `VARCHAR(100)` | `NOT NULL` | Salinan nama menu saat transaksi terjadi agar riwayat tetap utuh meski menu diubah nanti. |
| `variant_name_snapshot` | `VARCHAR(100)` | `DEFAULT NULL` | Salinan nama varian saat transaksi terjadi. |
| `unit_price` | `NUMERIC(12,2)` | `NOT NULL`, `CHECK (unit_price >= 0)` | Salinan harga satuan resmi saat dibeli. |
| `quantity` | `INT` | `NOT NULL`, `CHECK (quantity > 0)` | Jumlah porsi/cup yang dipesan. |
| `subtotal` | `NUMERIC(12,2)` | `GENERATED ALWAYS AS (unit_price * quantity::NUMERIC) STORED` | Total per baris item yang dihitung otomatis oleh PostgreSQL. |
| `notes` | `TEXT` | `CHECK (notes IS NULL OR length(btrim(notes)) > 0)` | Catatan khusus pelanggan untuk item tersebut. |

### 3.4 Trigger, Fungsi Helper, 4 Stored Procedure (RPC), RLS & Storage

1. **Fungsi Helper & Trigger Autentikasi:**
   - `public.current_user_role()` & `public.is_owner()`: Fungsi `SECURITY DEFINER` untuk memeriksa peran pengguna login aktif secara aman dari `public.profiles`.
   - `public.handle_new_auth_user()` + Trigger `on_auth_user_created`: Otomatis membuat baris profil pada `public.profiles` setiap kali akun baru dibuat di `auth.users` dengan role default `'kasir'`.
2. **4 Stored Procedure / RPC Inti:**
   - **`public.create_pos_transaction(...)`:** Memproses checkout secara atomik. Memvalidasi peran aktif, mengecek uang tunai atau keberadaan file bukti QRIS di bucket `qris-proofs`, melakukan **Row-Level Locking (`FOR UPDATE` urutan UUID deterministik)** pada `menus` dan `menu_variants`, memverifikasi stok & harga master di server, memotong `menus.stock`, menghitung kembalian otomatis, dan menyisipkan `transactions` + `transaction_items`.
   - **`public.admin_adjust_menu_stock(p_menu_id, p_delta)`:** Menambah/mengurangi stok fisik (`+/-`) khusus Owner aktif dengan penguncian baris dan penolakan bila stok akhir menjadi negatif.
   - **`public.admin_manage_menu_variant(...)`:** Mengelola varian menu (`create`, `update`, `toggle_active`, `delete`) khusus Owner dengan pencegahan duplikasi nama serta larangan menghapus varian yang sudah pernah terjual.
   - **`public.get_sales_recap(p_start_time, p_end_time)`:** Menghasilkan ringkasan JSON omzet total, jumlah struk, rincian Tunai vs QRIS, rata-rata per struk, total item terjual, dan 10 menu terlaris; berjalan dengan `SECURITY INVOKER` sehingga mengikuti isolasi RLS secara otomatis.
3. **Kebijakan Keamanan Row-Level Security (RLS):**
   - `profiles`: Pengguna hanya bisa melihat profilnya sendiri, sedangkan Owner bisa membaca seluruh profil.
   - `menus` & `menu_variants`: Kasir hanya membaca menu dan varian yang aktif; Owner dapat membaca, menambah, dan mengubah seluruh katalog (penulisan varian wajib via RPC).
   - `transactions` & `transaction_items`: Kasir hanya melihat transaksi miliknya sendiri (`profile_id = auth.uid()`), sedangkan Owner melihat seluruh transaksi warkop. Penulisan transaksi wajib lewat RPC `create_pos_transaction` (*Least Privilege*).
4. **2 Ruang Penyimpanan Gambar (Supabase Storage):**
   - **`menu-images` (Publik Baca):** Dapat dilihat semua pengguna terautentikasi untuk foto produk; hanya Owner yang berhak mengunggah, memperbarui, atau menghapus.
   - **`qris-proofs` (Privat):** Kasir/Owner hanya boleh mengunggah ke sub-folder sesuai UID miliknya (`<uid>/<file>`), sedangkan akses lihat/audit hanya terbuka untuk Owner melalui **Signed URL** sementara berdurasi 5 menit (300 detik).
5. **Data Awal (*Seed*):** Tersedia 60 menu resmi (56 menu utama warkop + 4 menu uji) lengkap dengan 54 varian rasa/suhu pada `supabase/seed.sql`.

---

## 4. Struktur Folder & File (Kegunaan + Alasan Pembuatan)

Berikut susunan direktori dan berkas inti aplikasi Warkop NR POS yang terstruktur secara modular:

```text
WarkopNR-Pwa-Complete/
├── public/
│   ├── images/
│   │   └── LogoNR.jpg              # Logo resmi Warung Kopi Nikmat Rasa
│   └── manifest.json               # Metadata aplikasi web progresif Warkop NR
├── src/
│   ├── proxy.js                    # Pintu masuk Next.js Proxy autentikasi
│   ├── app/
│   │   ├── favicon.ico             # Ikon tab peramban
│   │   ├── globals.css             # Tema Coklat Klasik, animasi CSS/SVG & layout cetak struk
│   │   ├── layout.js               # Root HTML layout, Global Splash Screen & font Inter
│   │   ├── error.js                # Batas pemulihan error global App Router
│   │   ├── not-found.js            # Halaman fallback 404
│   │   ├── login/
│   │   │   └── page.js             # Halaman Login publik
│   │   ├── (authenticated)/
│   │   │   ├── layout.js           # Guard sesi & profil aktif untuk rute terlindungi
│   │   │   ├── loading.js          # Kerangka loading skeleton instan bertema Coklat Klasik
│   │   │   ├── page.js             # Dashboard Owner (/)
│   │   │   ├── menu/page.js        # Halaman Kelola Menu Owner (/menu)
│   │   │   ├── pos/page.js         # Halaman Terminal Kasir POS (/pos)
│   │   │   ├── rekap/page.js       # Halaman Rekap Penjualan (/rekap)
│   │   │   └── transaksi/page.js   # Halaman Audit Semua Transaksi Owner (/transaksi)
│   │   └── actions/
│   │       ├── auth.js             # Server Actions: cache() profil aktif, login RBAC, logout
│   │       ├── checkout.js         # Server Action: checkout atomik via RPC
│   │       ├── menu.js             # Server Actions: tambah/ubah menu, stok +/-, varian
│   │       ├── rekap.js            # Server Action: agregasi rekap rentang tanggal WIB
│   │       └── transaction.js      # Server Actions: riwayat transaksi & Signed URL QRIS
│   ├── services/
│   │   ├── dashboard.js            # Query agregat metrik dashboard & 5 transaksi terbaru
│   │   └── menu.js                 # Query katalog menu aktif & menu lengkap Owner
│   ├── components/
│   │   ├── auth/
│   │   │   └── login-form.js       # Form login interaktif + modal feedback status
│   │   ├── dashboard/              # Komponen visualisasi metrik Dashboard Owner (termasuk panel info collapsible)
│   │   ├── layout/                 # Shell, Sidebar, Header (jam WIB), Drawer, Panduan (?)
│   │   ├── menu/                   # Komponen Kelola Menu, form 7 field, & kelola varian
│   │   ├── pos/                    # Katalog, cari, keranjang, modal varian, bayar, & struk
│   │   ├── rekap/                  # Tampilan filter periode, grafik, top menu & ekspor
│   │   ├── transactions/           # Tabel transaksi, rincian tunai, & penampil bukti QRIS
│   │   └── ui/                     # Komponen pakai-ulang: AppSplashScreen, Modal Portal, Logo, Status Modal, Toast
│   └── lib/
│       ├── format.js               # Formatter Rupiah & waktu WIB deterministik (SSR-safe)
│       ├── constants/categories.js # Definisi 6 kategori resmi menu & mapper
│       ├── export/                 # Modul generator dokumen PDF (pdf.js) & Excel (excel.js)
│       ├── supabase/               # Klien browser, server, & handler sesi Proxy Edge
│       ├── utils/logger.js         # Logger terminal terstruktur berstempel waktu WIB
│       └── validation/auth.js      # Normalisasi email & validasi kredensial login
├── supabase/
│   ├── config.toml                 # Konfigurasi proyek Supabase lokal
│   ├── migrations/
│   │   └── 20261203000000_canonical_warkopnr_schema.sql
│   └── seed.sql                    # Data awal 60 menu dan 54 varian
├── tests/
│   ├── unit/                       # Suite unit test Vitest
│   └── e2e/                        # Suite pengujian end-to-end Playwright
├── next.config.mjs                 # Pengaturan Next.js & HTTP Security Headers
├── eslint.config.mjs               # Konfigurasi ESLint proyek
├── knip.json                       # Konfigurasi deteksi kode mati Knip
├── .dependency-cruiser.mjs         # Aturan arsitektur bebas circular dependency
├── vitest.config.mjs               # Konfigurasi Vitest
└── playwright.config.mjs           # Konfigurasi Playwright
```

### Tabel Pemetaan Kegunaan & Alasan Pembuatan

| Folder / File | Kegunaan (Untuk Apa) | Alasan Dibuat (Mengapa Dipisah / Dibuat) |
| :--- | :--- | :--- |
| `src/proxy.js` & `src/lib/supabase/proxy.js` | Menyegarkan token sesi tiap request, fast-path rute tanpa cookie `sb-*`, membersihkan cookie usang, menjaga rute Owner, dan timeout cepat 2500ms. | Memisahkan logika pengamanan sesi di level Edge agar seluruh halaman terlindungi dari akses tanpa login maupun error token kedaluwarsa. |
| `src/app/(authenticated)/layout.js` & `loading.js` | Memverifikasi ulang user, profil, dan status `is_active` dari server (dideduplikasi via React `cache()`) serta menyajikan kerangka pemuatan instan. | Menerapkan validasi berlapis di Server Component sekaligus memberikan umpan balik visual cepat saat perpindahan halaman pertama kali. |
| `src/app/actions/` (`auth.js`, `checkout.js`, `menu.js`, `rekap.js`, `transaction.js`) | Kumpulan Server Actions mutasi & query terotorisasi menuju Supabase Auth, Storage, dan 4 RPC PostgreSQL dengan eksekusi paralel (`Promise.all`) pada `/pos` & `/rekap`. | Memastikan seluruh operasi sensitif (login, potong stok, ubah harga, hitung rekap, pembuatan Signed URL) berjalan di server yang aman dan cepat. |
| `src/services/` (`dashboard.js`, `menu.js`) | Lapisan pengambilan data khusus Server Components (dashboard & daftar menu). | Memisahkan kueri baca (*read query*) berat — seperti pagination batching 1.000 baris di `dashboard.js` — dari komponen antarmuka UI. |
| `src/components/layout/` | Kerangka navigasi responsif: Sidebar tetap desktop (`prefetch={true}`), Drawer & Bottom Nav mobile, Header + Jam WIB + Panduan `?`, serta reset bersih saat logout. | Menjaga navigasi tetap persisten sementara konten antarhalaman berpindah mulus tanpa muat ulang penuh. |
| `src/components/ui/` | Komponen antarmuka pakai-ulang: `AppSplashScreen` (gerbang pembuka global 1x per tab), `Modal` (React Portal), `StatusFeedbackModal` (animasi SVG sukses/gagal), `AppLogo`, dan `Toast`. | Menyediakan pembuka aplikasi yang elegan, menghindari duplikasi kode dialog, dan mencegah bug posisi *overflow/backdrop-filter* dengan merender modal langsung ke `document.body`. |
| `src/components/pos/` | Modul terminal kasir lengkap dari pencarian/kategori (`menu-search.js`), katalog (`menu-catalog.js`), pilih varian (`variant-modal.js`), keranjang (`cart-panel.js`), pembayaran (`checkout-modal.js`), hingga struk cetak (`receipt-modal.js`). | Memecah alur POS yang kompleks menjadi komponen kecil fokus sehingga mudah diuji serta mendukung pembaruan stok secara *real-time*. |
| `src/components/menu/` | Antarmuka manajemen menu Owner: daftar & filter (`menu-manager.js`), formulir 7 field + unggah foto (`menu-form-modal.js`), serta CRUD varian (`variant-manager-modal.js`). | Memberi kontrol terpisah khusus Owner tanpa mencemari komponen terminal POS Kasir. |
| `src/components/rekap/` & `src/lib/export/` | Analitik rekapitulasi penjualan (`rekap-view.js`) plus ekspor PDF (`pdf.js`) dan Excel (`excel.js`). | Memisahkan logika konstruksi PDF/XLSX agar hanya dimuat saat dibutuhkan dan mudah dipelihara terpisah dari tampilan grafik. |
| `src/components/transactions/transactions-view.js` | Audit transaksi Owner lengkap dengan filter rentang tanggal WIB, rincian uang tunai/kembalian, dan lightbox zoom bukti QRIS. | Menyediakan pusat verifikasi keuangan bagi pemilik tanpa mengganggu alur kasir yang berjalan. |
| `src/lib/format.js` & `src/lib/constants/categories.js` | Formatter Rupiah, tanggal/jam Asia/Jakarta deterministik, dan daftar 6 kategori resmi menu. | Menghilangkan perbedaan format tanggal antara Node.js server dan browser client serta menyatukan definisi kategori pada satu sumber kebenaran. |
| `src/lib/utils/logger.js` | Mencatat peringatan konfigurasi, runtime warning, dan error aplikasi terformat WIB ke terminal. | Mempermudah pemantauan masalah operasional di server tanpa mengotori terminal dengan stack trace mentah. |

---

## 5. Alur Kerja & Penjelasan Setiap Halaman Website

### 5.1 Alur Pengguna Berdasarkan Peran

```mermaid
flowchart TD
    A[Pengguna Buka Aplikasi] --> B{Sudah Login & Profil Aktif?}
    B -- Tidak --> C["Halaman /login (Validasi Email & Password)"]
    C --> D[Cek Role di public.profiles]
    B -- Ya --> D

    D -- Role: owner --> E["Dashboard Owner (/)"]
    E --> F["Kelola Menu (/menu): Tambah/Edit 7 Field, Varian, Stok +/-"]
    E --> G["Rekap Penjualan Global (/rekap): Filter WIB & Export PDF/Excel"]
    E --> H["Semua Transaksi (/transaksi): Audit Tunai & Foto QRIS"]

    D -- Role: kasir --> I["Halaman POS (/pos): 6 Kategori, Varian, Tunai/QRIS, Struk"]
    I --> J["Rekap Shift Pribadi (/rekap): Isolasi RLS Milik Kasir Sendiri"]
```

### 5.2 Rincian Fitur Tiap Halaman

1. **Halaman Masuk (`/login`)**
   - Menampilkan logo resmi **Warkop NR** dalam bingkai Coklat Klasik beserta badge *"Point of Sale & Manajemen Warkop"*.
   - Memvalidasi email & kata sandi (tanpa menghapus spasi karakter kata sandi asli).
   - **Login Gagal:** Memunculkan popup animasi error (`StatusFeedbackModal`) yang menjelaskan penyebab spesifik (kredensial salah, akun dinonaktifkan, atau server database tidak terjangkau) dengan tombol *"Coba Lagi"*.
   - **Login Berhasil:** Memunculkan popup animasi centang sukses selama transisi singkat sebelum otomatis mengarahkan Owner ke `/` dan Kasir ke `/pos`.

2. **Dashboard Owner (`/`)**
   - Hanya dapat diakses oleh `owner` (Kasir otomatis diarahkan ke `/pos`).
   - Menampilkan **4 Kartu KPI** (*Total Penjualan*, *Jumlah Transaksi*, *Pembayaran Tunai*, *Pembayaran QRIS*) dengan angka `tabular-nums` sejajar.
   - **Grafik Penjualan Mixed (SVG Bar + Line)** interaktif untuk 5 transaksi terakhir lengkap dengan tooltip hover, **Perbandingan Pembayaran Tunai vs QRIS**, dan **Tabel 5 Transaksi Terbaru**.

3. **Kelola Menu Owner (`/menu`)**
   - Kartu ringkasan jumlah total menu, menu aktif, nonaktif, dan stok habis.
   - Pencarian dan filter berdasarkan **6 kategori resmi** (`Minuman Es`, `Kopi`, `Minuman Panas`, `Nasi`, `Mie`, `Snack`), status aktif, maupun ketersediaan stok.
   - **Formulir Tambah / Edit Menu (`menu-form-modal.js`):** Mengelola penuh **7 data produk**: Nama Menu, Kategori, Harga, Stok Langsung, Deskripsi, Foto Produk (`menu-images`), dan Status Aktif.
   - **Penyesuaian Stok Cepat (`+` / `-`):** Mengubah stok fisik secara instan via RPC atomik `admin_adjust_menu_stock` dengan notifikasi toast dan animasi feedback.
   - **Kelola Varian (`variant-manager-modal.js`):** Menambah, mengubah harga/nama, menonaktifkan, atau menghapus varian menu via RPC `admin_manage_menu_variant`.
   - **Konfirmasi Aman:** Menonaktifkan menu memerlukan dialog konfirmasi eksplisit terlebih dahulu.

4. **Halaman Terminal POS (`/pos`)**
   - Menampilkan katalog menu aktif secara *real-time* (didukung sinkronisasi perubahan stok langsung dari database).
   - Pencarian instan, filter stok (*Semua*, *Tersedia*, *Habis*), dan bilah pill **6 kategori resmi**.
   - **Pilihan Varian & Catatan (`variant-modal.js`):** Jika menu memiliki varian, kasir memilih varian harga beserta catatan khusus hingga 150 karakter; untuk menu tanpa varian dapat langsung ditambahkan ke keranjang dalam 1 klik.
   - **Keranjang Belanja (`cart-panel.js` & `cart-mobile-drawer.js`):** Panel kanan (desktop) dan bottom drawer (mobile) dengan kontrol kuantitas yang terkunci otomatis terhadap batas stok, ubah catatan per item, serta animasi pulse tiap item baru masuk.
   - **Checkout Pembayaran (`checkout-modal.js`):**
     - **Metode Tunai:** Tersedia tombol nominal cepat (*Uang Pas*, *Rp 20.000*, *Rp 50.000*, *Rp 100.000*) dan input nominal bebas dengan perhitungan kembalian otomatis.
     - **Metode QRIS:** Mewajibkan unggahan foto bukti transfer (JPG/PNG/WEBP) ke bucket privat `qris-proofs` sebelum transaksi dapat dikonfirmasi.
     - **Feedback Kegagalan:** Menampilkan popup error informatif bila stok berubah/habis atau bukti QRIS gagal diunggah.
   - **Struk Digital & Cetak Thermal (`receipt-modal.js`):** Memadukan header animasi checkmark sukses (kode struk + kembalian/status QRIS) dengan layout struk monospasi siap cetak kompatibel kertas **58mm & 80mm**.

5. **Halaman Rekap Penjualan (`/rekap`)**
   - **Isolasi Data Sesuai Peran:** Owner meninjau rekap seluruh warung kopi; Kasir hanya melihat rekap penjualan pribadinya (dijaga oleh RLS PostgreSQL dan `get_sales_recap`).
   - **4 Mode Filter Periode (WIB):** *Harian*, *Mingguan (Senin–Minggu)*, *Bulanan*, dan *Rentang Tanggal Kustom* (otomatis menukar urutan bila tanggal awal > akhir).
   - **Tombol Refresh:** Mengambil ulang data terbaru dari server secara instan disertai notifikasi umpan balik.
   - **Visualisasi & Ekspor:** Menyajikan KPI omzet, grafik tren penjualan, proporsi Tunai vs QRIS, peringkat Menu Terlaris, rincian transaksi yang dapat diperluas per struk, serta tombol **Export PDF (A4)** dan **Export Excel (`.xlsx` 3 sheet)** lengkap dengan popup status sukses setelah unduhan selesai.

6. **Semua Transaksi Owner (`/transaksi`)**
   - Pusat audit khusus Owner untuk memeriksa seluruh riwayat transaksi lintas kasir.
   - Filter cepat berdasarkan **preset rentang tanggal WIB** (*Semua*, *Hari Ini*, *7 Hari Terakhir*, *Bulan Ini*, atau *Rentang Kustom*), pencarian kode/nama kasir/menu, dan filter metode bayar.
   - Menampilkan rincian lengkap setiap item, catatan pesanan, nominal **Uang Diterima & Kembalian** untuk transaksi Tunai, serta tombol lihat **Foto Bukti QRIS** melalui *lightbox* dengan fitur perbesaran (*zoom* `1x`, `1.5x`, `2x`) menggunakan Signed URL sementara.

7. **Fitur Pendukung Antarmuka Global**
   - **Global Entry Splash Screen (`app-splash-screen.js`):** Gerbang pembuka animasi Pure SVG + CSS cangkir kopi klasik yang langsung tampil di awal pembukaan tab baru (baik belum maupun sudah login), dilengkapi tombol *"Lewati"* dan otomatis tidak mengulang saat navigasi antarhalaman dalam tab yang sama.
   - **Tema Coklat Klasik (`#DEB887` & `#FFFFFF`):** Kontras teks gelap `#2C1D11` di atas permukaan putih dan krem hangat `#FAF6F0`, aksen garis atas kartu, hover elevation halus, perataan angka finansial `tabular-nums`, dan panel info teknis Dashboard yang tertutup rapi secara default.
   - **Jam & Tanggal Live WIB di Header:** Memastikan operator selalu memiliki acuan waktu operasional Indonesia Barat yang presisi, ditemani badge pill peran (`OWNER` / `KASIR`).
   - **Popup Panduan `?` (`help-guide-modal.js`):** Panduan operasional terintegrasi langsung di header aplikasi yang isinya menyesuaikan peran pengguna.
   - **Sistem Animasi Status & Transisi Halus:** Animasi perpindahan halaman, swipe kartu berurutan dari kiri ke kanan, pertumbuhan batang/garis grafik, serta animasi pure SVG + CSS pada modal status sukses/gagal (menghormati pengaturan *prefers-reduced-motion*).

---

## 6. Rangkuman & Deskripsi Menyeluruh Projek

**Warkop NR POS** adalah sistem Point of Sale dan manajemen operasional berbasis web yang dirancang khusus untuk memodernisasi alur penjualan Warung Kopi Nikmat Rasa dari hulu ke hilir. Dengan memadukan **Next.js 16 App Router**, **React 19**, **Tailwind CSS 4**, serta **Supabase PostgreSQL 17**, aplikasi ini menghadirkan pencatatan transaksi kasir yang cepat, akurat, dan terhubung langsung ke server database secara *real-time*.

Keunggulan utama sistem terletak pada ketahanan arsitektur keuangannya: seluruh mutasi pembayaran dan pemotongan stok dieksekusi secara atomik di dalam satu transaksi database (`create_pos_transaction` dengan *row-level locking*), harga dikunci terhadap master database untuk mencegah manipulasi, bukti transfer QRIS diamankan dalam penyimpanan privat bertaut Signed URL, serta akses data antara **Owner** dan **Kasir** dipisahkan secara ketat hingga tingkat baris tabel (*Row-Level Security*). Dipadukan dengan antarmuka **Coklat Klasik** yang bersih, jam WIB langsung, panduan operasional bawaan, laporan rekap interaktif berformat PDF maupun Excel, serta verifikasi otomatis bebas error pada ESLint, Knip, Dependency Cruiser, Vitest, dan Playwright, **Warkop NR POS** siap digunakan secara profesional untuk mendukung operasional kasir harian maupun presentasi akademik dan bisnis.
