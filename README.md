# Warkop NR POS PWA

> Sistem Point of Sale (POS) berbasis Progressive Web App (PWA) modern, responsif, dan offline-first untuk operasional kasir serta manajemen penjualan internal Warkop NR.

![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19.3.0-blue?style=flat-square&logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-38B2AC?style=flat-square&logo=tailwind-css)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase)
![PWA](https://img.shields.io/badge/PWA-Offline--First-orange?style=flat-square)
![Vitest](https://img.shields.io/badge/Testing-Vitest_%7C_Playwright-brightgreen?style=flat-square)

---

## 1. Tentang Proyek

**Warkop NR POS PWA** adalah aplikasi kasir internal yang dirancang untuk mendigitalkan proses pencatatan pesanan, pengelolaan persediaan bahan/menu, dan rekapitulasi penjualan harian di Warkop NR. 

Sistem ini dibangun dengan pendekatan **Offline-First**, memastikan transaksi kasir tetap dapat berjalan lancar tanpa hambatan meskipun koneksi internet di lokasi mengalami gangguan atau instabilitas. Seluruh transaksi offline disimpan secara aman di browser lokal dan otomatis disinkronisasi ke server pusat saat konektivitas kembali pulih.

### Pengguna Utama
1. **Kasir (Cashier):** Melayani pemesanan pelanggan, memproses pembayaran (Tunai & QRIS), mencetak nota digital, serta melihat rekap transaksi shift harian pribadi.
2. **Pemilik (Owner):** Memantau metrik performa penjualan melalui dashboard, mengelola akun kasir, mengaudit seluruh riwayat transaksi, memeriksa bukti transfer QRIS, dan mengawasi stok menu. Owner juga memiliki fleksibilitas penuh untuk bertindak sebagai kasir langsung di antarmuka POS.

---

## 2. Fitur Utama

### 🔐 Autentikasi & Otorisasi Berbasis Peran (RBAC)
- Autentikasi aman melalui Supabase Auth dengan proteksi session cookie di sisi server (SSR).
- Redirection otomatis berdasarkan peran pengguna saat login (Owner diarahkan ke Dashboard, Kasir diarahkan langsung ke antarmuka POS).
- Proteksi rute menyeluruh pada Server Components dan Server Actions.

### ☕ Antarmuka Point of Sale (POS)
- Katalog menu interaktif dengan pencarian cepat dan pengelompokan kategori.
- Manajemen keranjang belanja (*cart*) yang responsif dengan laci (*drawer*) untuk perangkat seluler.
- Indikator ketersediaan stok real-time untuk mencegah penjualan melebihi kapasitas inventaris.

### 💳 Checkout & Pembayaran Fleksibel
- **Tunai (Cash):** Kalkulasi otomatis nominal bayar, uang pas, dan uang kembalian.
- **QRIS:** Fitur unggah bukti pembayaran langsung dari kamera atau galeri perangkat kasir.
- **Idempotency Protection:** Setiap proses checkout dilengkapi dengan `idempotency_key` untuk mencegah duplikasi order akibat penekanan ganda atau koneksi lambat.

### 📴 Offline-First & Background Synchronization
- **IndexedDB Storage:** Transaksi saat offline tersimpan secara persisten pada penyimpanan lokal browser (`warkopnr-pos-db`).
- **Sync Engine:** Antrean transaksi offline (*offline queue*) otomatis disinkronisasikan ke Supabase PostgreSQL secara berurutan (*FIFO*) saat jaringan kembali online.
- **Service Worker & App Shell:** Caching cerdas untuk aset statis dan halaman fallback offline (`offline.html`).

### 🧾 Nota Digital (Digital Receipt)
- Tampilan nota digital instan setelah transaksi berhasil diproses.
- Rincian lengkap: nomor faktur (*invoice*), nama kasir, daftar item, metode pembayaran, nominal tunai, dan kembalian.

### 📊 Riwayat & Rekap Transaksi Penjualan
- Rekapitulasi penjualan harian komprehensif (total omzet, jumlah transaksi, breakdown metode tunai vs QRIS).
- Kasir hanya dapat melihat riwayat transaksi dan rekap penjualan milik pribadi.
- Owner memiliki visibilitas penuh ke seluruh transaksi dari semua kasir, dilengkapi akses melihat bukti QRIS privat melalui Signed URL berbatas waktu.

### 👥 Manajemen Akun Kasir (Owner Only)
- Owner dapat mendaftarkan akun kasir baru secara terpusat melalui Server Actions yang memanfaatkan Admin Client terproteksi.
- Fitur aktifkan / nonaktifkan akun kasir secara instan tanpa menghapus riwayat transaksi lama.

---

## 3. Matriks Hak Akses Pengguna (RBAC)

| Modul & Fitur | Halaman / Rute | Owner | Cashier | Keterangan |
| :--- | :--- | :---: | :---: | :--- |
| **Login Aplikasi** | `/login` | ✅ | ✅ | Autentikasi email & kata sandi |
| **Dashboard Utama & Metrik** | `/` | ✅ | ❌ | Ringkasan omzet, grafik, dan statistik toko |
| **Terminal POS (Kasir)** | `/pos` | ✅ | ✅ | Transaksi penjualan, keranjang, & checkout |
| **Riwayat Transaksi Pribadi** | `/transaksi` | ✅ | ✅ | Melihat transaksi yang diproses diri sendiri |
| **Riwayat Transaksi Global** | `/transaksi` | ✅ | ❌ | Melihat seluruh transaksi dari semua kasir |
| **Lihat Bukti Transfer QRIS** | `/transaksi` | ✅ | ❌ | Dibatasi via Signed URL privat |
| **Rekap Penjualan Pribadi** | `/rekap` | ✅ | ✅ | Total omzet dan penjualan shift harian pribadi |
| **Rekap Penjualan Seluruh Kasir** | `/rekap` | ✅ | ❌ | Rekapitulasi total toko gabungan |
| **Kelola Akun Kasir** | `/kasir` | ✅ | ❌ | Tambah kasir baru & toggle status aktif |

---

## 4. Teknologi yang Digunakan

| Kategori | Teknologi | Versi | Fungsi dalam Sistem |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js | `16.4.6` | App Router, Server Components, Server Actions, & PPR |
| **UI Library** | React | `19.3.0` | Library antarmuka komponen reaktif |
| **Styling** | Tailwind CSS | `4.3.3` | Utility-first CSS modern terintegrasi engine Turbopack |
| **Database & Auth** | Supabase | `@supabase/ssr ^0.12.7`<br>`@supabase/supabase-js ^2.119.0` | PostgreSQL, Auth, Row Level Security, & Storage |
| **Offline Storage** | IndexedDB | Native Web API | Penyimpanan antrean transaksi & cache data lokal |
| **PWA Engine** | Service Worker | Native Web API | Caching app shell dan fungsionalitas aplikasi offline |
| **Unit Testing** | Vitest & JSDOM | `^5.1.0` / `^31.0.1` | Pengujian unit validasi, format data, & offline sync |
| **E2E Testing** | Playwright | `^1.65.1` | Pengujian simulasi alur checkout, login, & RBAC di browser |
| **Code Quality** | ESLint & Knip | `^9` / `^6.45.1` | Analisis statis kode dan eliminasi dependensi/file tidak terpakai |

---

## 5. Arsitektur Sistem

Aplikasi ini menggunakan pola arsitektur **Hybrid Client-Server dengan Offline Synchronization**:

```mermaid
flowchart TD
    subgraph Browser ["Klien (Browser / Mobile PWA)"]
        UI["UI Kasir & Dashboard (React 19)"]
        SW["Service Worker (Cache Shell & Assets)"]
        IDB[("IndexedDB (Offline Queue)")]
        SyncEngine["Sync Engine (Network Watcher)"]
    end

    subgraph NextServer ["Next.js Server (App Router)"]
        Proxy["Proxy Auth & Session Validator"]
        SA["Server Actions (checkout, cashier, auth)"]
        SC["Server Components (Data Fetching)"]
        AdminSDK["Supabase Admin Client (Service Role)"]
    end

    subgraph SupabasePlatform ["Supabase Cloud / Local"]
        AuthService["Supabase Auth (JWT)"]
        Storage["Storage (qris-proofs / menu-images)"]
        Postgres[("PostgreSQL DB (RLS Protected)")]
        RPC["RPC: create_pos_transaction"]
    end

    UI -->|Render & Action| SC
    UI -->|Form Submission| SA
    UI <-->|Simpan saat Offline| IDB
    SyncEngine <-->|Monitor Jaringan| IDB
    SyncEngine -->|Flush Transaksi saat Online| SA
    SW -.->|Sajikan Aset Offline| UI

    Proxy -->|Refresh Session| AuthService
    SA -->|Panggil Prosedur Atomik| RPC
    RPC -->|ACID: Potong Stok & Insert| Postgres
    SA -->|Manajemen Akun| AdminSDK
    AdminSDK -->|Privileged API| AuthService
    SA -->|Upload Bukti| Storage
```

### Karakteristik Desain Arsitektur:
1. **Server Actions & Server Components:** Mengurangi pengiriman JavaScript ke browser (*zero client bundle* untuk logika backend).
2. **PostgreSQL RPC Atomik (`create_pos_transaction`):** Eksekusi checkout (pemotongan stok, pencatatan transaksi, dan validasi idempotensi) dieksekusi dalam satu transaksi database ACID terisolasi.
3. **Penyimpanan Gambar Aman:** Bucket `qris-proofs` berstatus privat; hanya pemilik toko yang dapat meminta URL sementara (*Signed URL*) untuk melihat bukti pembayaran.
4. **Server-Only Isolation:** Kunci administratif `SUPABASE_SERVICE_ROLE_KEY` hanya berjalan di backend dan terisolasi dari browser client.

---

## 6. Struktur Direktori Proyek

```text
WarkopNR-Pwa/
├── .agents/                    # Aturan dan keahlian rekayasa perangkat lunak agen
├── docs/                       # Dokumentasi arsitektur, laporan QA, dan audit
├── public/                     # Aset publik, manifest PWA, & Service Worker
│   ├── manifest.json           # Konfigurasi PWA Web App Manifest
│   ├── offline.html            # Halaman fallback saat browser offline tanpa cache
│   └── sw.js                   # Service Worker untuk caching aplikasi offline
├── src/
│   ├── app/                    # Next.js App Router (Rute & Layout)
│   │   ├── (authenticated)/    # Rute terproteksi sesi (Dashboard, POS, Kasir, Rekap)
│   │   ├── actions/            # Next.js Server Actions (Checkout, Cashier, Auth)
│   │   ├── login/              # Halaman autentikasi kasir & owner
│   │   ├── globals.css         # Styling global Tailwind CSS
│   │   └── layout.js           # Root layout aplikasi
│   ├── components/             # Komponen antarmuka pengguna
│   │   ├── auth/               # Komponen form login
│   │   ├── cashier/            # Manajemen kasir (tabel, modal, toggle)
│   │   ├── dashboard/          # Kartu statistik & grafik ringkasan
│   │   ├── layout/             # Shell, sidebar, header, & navigasi bawah seluler
│   │   ├── pos/                # Katalog menu, keranjang, modal checkout, & nota
│   │   ├── pwa/                # Registrasi Service Worker di sisi klien
│   │   └── rekap/              # Tampilan laporan rekapitulasi penjualan
│   ├── hooks/                  # Custom React Hooks (indikator sinkronisasi jaringan)
│   ├── lib/                    # Utilitas pustaka bersama
│   │   ├── offline/            # Modul IndexedDB dan Sync Engine
│   │   ├── supabase/           # Inisialisasi client Supabase (Browser, Server, Admin)
│   │   └── validation/         # Skema validasi input form
│   ├── proxy.js                # Penanganan sesi Supabase SSR
│   └── services/               # Lapisan data fetching database & autentikasi
├── supabase/
│   ├── config.toml             # Konfigurasi Supabase CLI Local
│   └── migrations/             # Berkas migrasi skema SQL terkelola
├── tests/
│   ├── e2e/                    # Pengujian end-to-end browser dengan Playwright
│   └── unit/                   # Pengujian unit logic validasi & sinkronisasi
├── .env.example                # Template variabel lingkungan
├── .gitignore                  # Berkas pengecualian Git
├── next.config.mjs             # Konfigurasi Next.js
├── package.json                # Daftar dependensi dan script proyek
├── playwright.config.mjs       # Konfigurasi pengujian Playwright
└── vitest.config.mjs           # Konfigurasi pengujian Vitest
```

---

## 7. Skema Basis Data

Sistem basis data PostgreSQL menggunakan 4 tabel utama pada skema `public`:

1. **`profiles`**: Menyimpan profil identitas akun kasir dan owner yang terhubung dengan `auth.users` Supabase.
   - Kolom utama: `id` (UUID, PK), `name`, `role` (`owner` | `cashier`), `is_active` (boolean).
2. **`menus`**: Menyimpan katalog menu makanan dan minuman.
   - Kolom utama: `id` (UUID, PK), `name`, `category`, `price`, `cost_price`, `stock`, `min_stock`, `is_active`, `image_url`.
3. **`transactions`**: Header transaksi pembayaran.
   - Kolom utama: `id` (UUID, PK), `invoice_number`, `cashier_id` (FK `profiles.id`), `total_amount`, `payment_method` (`cash` | `qris`), `payment_status`, `cash_amount`, `change_amount`, `qris_proof_url`, `idempotency_key`.
4. **`transaction_items`**: Detail item barang dalam setiap transaksi.
   - Kolom utama: `id` (UUID, PK), `transaction_id` (FK `transactions.id`), `menu_id` (FK `menus.id`), `quantity`, `unit_price`, `subtotal`, `notes`.

### Database Logic Terproteksi:
- **`create_pos_transaction`**: Stored Procedure (RPC) dengan izin `SECURITY DEFINER` yang mengeksekusi validasi stok, pengurangan stok otomatis, perekaman invoice, dan pemenuhan order secara atomik.
- **Row Level Security (RLS):** Aktif pada seluruh tabel untuk menjamin integritas isolasi data antar kasir.

---

## 8. Persyaratan Sistem

Sebelum menjalankan proyek, pastikan perangkat pengembangan Anda telah terpasang:

- **Node.js:** Versi `20.x` LTS atau `22.x` LTS (direkomendasikan).
- **npm:** Versi `10.x` atau lebih baru.
- **Docker Desktop:** Wajib aktif jika menjalankan Supabase Local development.
- **Supabase CLI:** Dijalankan via `npx supabase`.
- **Git:** Untuk manajemen version control.
- **Web Browser:** Google Chrome, Microsoft Edge, atau browser berbasis Chromium modern untuk pengujian PWA & Service Worker.

---

## 9. Instalasi & Menjalankan Proyek

### Langkah 1: Kloning Repositori
```bash
git clone <repository-url>
cd WarkopNR-Pwa
```

### Langkah 2: Instalasi Dependensi
```bash
npm install
```

### Langkah 3: Menjalankan Supabase Local
Pastikan Docker Desktop sudah menyala di latar belakang, kemudian jalankan:
```bash
npx supabase start
```
*Perintah ini akan menyiapkan seluruh kontainer database PostgreSQL, auth server, in-bucket storage, dan emulator studio lokal.*

### Langkah 4: Konfigurasi Environment Variables
Salin file template `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```
Buka berkas `.env.local` dan lengkapi nilai konfigurasi API sesuai keluaran informasi dari terminal `npx supabase start`.

### Langkah 5: Menjalankan Development Server
```bash
npm run dev
```
Akses aplikasi melalui peramban web pada alamat: [http://localhost:3000](http://localhost:3000)

---

## 10. Konfigurasi Environment Variables

Konfigurasi lingkungan didefinisikan pada berkas `.env.local` (untuk lokal) atau dashboard hosting (untuk produksi):

| Variabel | Sifat | Deskripsi |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Public** | URL endpoint instans Supabase (Lokal atau Cloud). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Public** | Kunci anonim client-side untuk membaca data ber-RLS. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Kunci hak akses administratif server-side (manajemen akun kasir). |

> [!CAUTION]
> **PERINGATAN KEAMANAN:** Variabel `SUPABASE_SERVICE_ROLE_KEY` **DILARANG KERAS** diawali dengan `NEXT_PUBLIC_` atau dipanggil di Client Components. Kunci ini hanya digunakan secara internal oleh backend server untuk operasi berizin tinggi.

---

## 11. Pengujian Otomatis (Testing)

Proyek ini dilengkapi dengan suite pengujian otomatis berlapis:

```bash
# 1. Menjalankan linter kode (ESLint)
npm run lint

# 2. Menjalankan pengujian unit & integrasi (Vitest)
npm test

# 3. Menjalankan pengujian antarmuka pengguna E2E (Playwright)
npm run test:e2e

# 4. Melakukan simulasi kompilasi build produksi
npm run build
```

---

## 12. Keamanan Sistem

- **Row Level Security (RLS):** Mencegah manipulasi data transaksi lintas pengguna secara langsung pada level database engine.
- **Server-Side Authorization:** Setiap Server Action melakukan verifikasi session aktif dan hak akses peran (`requireRole`) sebelum memproses logika bisnis.
- **Enkripsi Kredensial:** Password pengguna dikelola secara terenkripsi oleh engine Supabase Auth.
- **Penyimpanan Bukti QRIS Terproteksi:** Seluruh file bukti pembayaran disimpan dalam bucket privat dan hanya dapat dibuka dengan URL bertanda tangan kriptografis (*Signed URL*) yang kedaluwarsa secara otomatis.
- **Isolasi Secret:** Kunci Service Role diamankan dari bundle peramban web dengan mekanisme *runtime environment check*.

---

## 13. Rencana Deployment

- **Version Control:** Kode sumber dikelola terpusat melalui repositori GitHub.
- **Hosting Aplikasi:** Direncanakan menggunakan platform Netlify dengan integrasi Next.js App Router.
- **Database Produksi:** Menggunakan instans terkelola Supabase Cloud.
- **Integritas Kredensial:** Seluruh konfigurasi produksi dimasukkan langsung melalui panel Netlify Environment Variables tanpa menyimpan file `.env.local` pada repositori publik.

*Catatan: Proyek ini saat ini berada pada tahap persiapan deployment awal (pre-deployment).*

---

## 14. Status Pengembangan

- [x] Arsitektur Autentikasi & RBAC (Owner & Kasir)
- [x] Modul Point of Sale (POS) & Checkout Kasir
- [x] Sistem Penyimpanan Offline & Background Sync (IndexedDB)
- [x] Perekaman Transaksi Atomik (RPC PostgreSQL)
- [x] Fitur Pembayaran Tunai & Upload Bukti QRIS
- [x] Rekapitulasi Penjualan Harian & Nota Digital
- [x] Manajemen Akun Kasir oleh Owner
- [x] Pengujian Otomatis (ESLint, Vitest, Playwright E2E)
- [ ] Integrasi Cetak Struk Fisik via Thermal Bluetooth Printer *(Pekerjaan Mendatang)*
- [ ] Otomasi Continuous Integration / Continuous Deployment (CI/CD) *(Pekerjaan Mendatang)*

---

## 15. Lisensi

Hak Cipta © 2026 Warkop NR. Seluruh hak cipta dilindungi undang-undang. Lisensi resmi penggunaan sistem ini ditentukan secara internal untuk operasional Warkop NR.
Dev- Dipzkyy
