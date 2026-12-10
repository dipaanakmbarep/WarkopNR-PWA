# Dokumentasi Teknis Lengkap (Master Uncensored) — Warkop NR POS PWA

> **Versi Dokumen:** 1.1 (Final ACC Master Technical Edition — 100% Sesuai Codebase Aktual)  
> **Proyek:** Warkop NR POS PWA (`warkopnr-pos` v0.1.0)  
> **Lingkup:** Dokumentasi Arsitektur Penuh — Online Real-Time + Global Entry Splash + Localtunnel Support + Hidden Offline-Sync Engine + Hybrid Launcher + Motion & Performance System + Pengujian Otomatis

---

## 1. Tujuan & Deskripsi Lengkap Projek

### 1.1 Latar Belakang Masalah Operasional
Warung Kopi Nikmat Rasa (Warkop NR) membutuhkan sistem Point of Sale internal yang tahan banting untuk menyelesaikan masalah operasional nyata:
1. **Kesalahan Hitung Tagihan & Kembalian:** Banyak variasi rasa/suhu (panas, es, dobel, susu, mix) berpotensi memicu kesalahan kalkulasi manual saat jam ramai.
2. **Inkonsistensi Stok Fisik:** Penjualan manual tidak memotong stok secara serentak, sehingga kasir berisiko menjual menu yang stoknya sudah habis.
3. **Audit Bukti Transfer QRIS:** Tanpa unggahan bukti terikat ID transaksi dan penyimpanan privat, pengecekan mutasi QRIS oleh Owner menjadi sulit.
4. **Rekapitulasi & Ekspor Harian/Periodik:** Pembuatan laporan harian, mingguan, bulanan, maupun rentang tanggal kustom membutuhkan agregasi otomatis dalam zona waktu **WIB (`Asia/Jakarta`, UTC+7)**.
5. **Ketahanan Koneksi (Hidden Offline Capability & Hybrid Dev):** Sistem dilengkapi lapisan penyimpanan lokal **IndexedDB + Service Worker** (yang disembunyikan dari UI publik melalui Feature Flag default `false`) serta **Hybrid Launcher** untuk lingkungan pengembangan ketika Docker lokal aktif maupun mati.

### 1.2 Tujuan Arsitektural & Keamanan
- **Pure JavaScript / JSX Tanpa TypeScript:** Seluruh kode (`src/`, `scripts/`, `tests/`, root configs) ditulis dalam JavaScript ES2024/JSX murni tanpa kompilasi TypeScript maupun ketergantungan animasi eksternal.
- **Database Integrity First:** Validasi harga master, pemotongan stok, penghitungan kembalian tunai, dan pemaksaan keberadaan bukti QRIS dikunci oleh Stored Procedure atomik dan `CHECK` constraint PostgreSQL 17.
- **Defense-in-Depth RBAC:** Penegakan hak akses Owner vs Kasir berjalan di **3 lapis sekaligus**: Edge Proxy (`src/lib/supabase/proxy.js`), Server Layout & Server Actions (`auth.js`, `menu.js`, `transaction.js`), serta PostgreSQL Row-Level Security (RLS).
- **Zero Technical Debt Gate:** Proyek menjaga standar ketat **0 ESLint error/warning**, **0 Knip unused**, **0 Circular Dependency**, **59/59 Unit Test Vitest lulus**, **Production Build Next.js 16 sukses**, dan **Playwright E2E lulus**.

---

## 2. Tech Stack Lengkap & Kegunaannya

| Kategori | Teknologi / Pustaka | Versi | Kegunaan Spesifik di Warkop NR POS PWA |
| :--- | :--- | :--- | :--- |
| **Core Framework** | Next.js (App Router + Turbopack) | `16.4.6` | Routing SSR/Streaming, Server Components, Server Actions, Edge Proxy (`src/proxy.js`), `cacheComponents: true`, `partialPrefetching: true`, dan header keamanan HTTP di `next.config.mjs`. |
| **UI Library** | React & React DOM | `19.3.0` | Antarmuka deklaratif berbasis `useActionState`, `useTransition`, `useSyncExternalStore` (hydrasi aman SSR/CSR), serta `createPortal` untuk `Modal`. |
| **Styling & Motion** | Tailwind CSS & `@tailwindcss/turbopack` | `4.3.3` | Utility styling tema **Coklat Klasik (`#DEB887` & `#FFFFFF`)**, responsivitas multi-perangkat, media cetak thermal (`58mm`/`80mm`), serta animasi pure CSS GPU-accelerated & SVG stroke-draw di `src/app/globals.css`. |
| **Bahasa** | JavaScript ES2024 / JSX | Native | Bahasa tunggal di seluruh codebase (dilarang TypeScript sesuai konvensi proyek). |
| **Backend & Database** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`) + PostgreSQL 17 | `2.119.0` / `0.12.7` | Autentikasi cookie SSR, kueri PostgREST berotorisasi RLS, 4 RPC atomik PL/pgSQL & SQL, Supabase Realtime stok `/pos`, dan 2 Storage Buckets (`menu-images` & `qris-proofs`). |
| **Container Runtime** | Docker & Supabase CLI | Lokal | Menjalankan stack Supabase lokal (PostgreSQL 17, GoTrue Auth, Kong Gateway, Storage API) untuk pengembangan dan E2E testing deterministik. |
| **Hidden Offline Engine** | IndexedDB Native (`WarkopNR_POS_DB`) | Browser API | Persistensi cache katalog menu (`menus`), antrean transaksi (`sync_queue`), dan stempel metadata (`sync_metadata`) serta `navigator.storage.persist()`. |
| **Concurrency Lock** | Web Locks API + LocalStorage Heartbeat Lease | Browser API | Mencegah eksekusi sinkronisasi antrean ganda lintas-tab melalui `navigator.locks.request()` dengan fallback TTL 25 detik & heartbeat 5 detik (`sync-engine.js`). |
| **PWA Worker** | Custom Service Worker (`warkopnr-v5`) | Browser API | Precache aset statis publik (`/offline.html`, `/manifest.json`, ikon), memblokir keras cache HTML/RSC/Auth, dan menjembatani `sync` event ke klien window (`public/sw.js`). |
| **Feature Flag & Hybrid CLI** | `features.js` + `scripts/dev-hybrid.mjs` | Node.js MJS | Menyembunyikan fitur offline-sync di UI publik secara default sambil mempertahankan integritas Knip, serta mendeteksi Docker ON/OFF otomatis saat `npm run dev`. |
| **Ekspor Dokumen** | `jspdf` + `jspdf-autotable` & `xlsx` (SheetJS) | `4.2.1` / `5.0.9` / `0.18.5` | Generator laporan Rekap PDF A4 siap cetak (`src/lib/export/pdf.js`) dan Excel 3 sheet (*Ringkasan*, *Detail Transaksi*, *Detail Item*) (`src/lib/export/excel.js`). |
| **Unit & Integration Test** | Vitest + Testing Library (`jsdom`) | `5.1.0` / `16.3.3` | Menguji 59 test case pada 5 suite unit test (`tests/unit/*.test.js`). |
| **E2E Browser Test** | Playwright | `1.65.1` | Menguji 11 file skenario E2E di browser nyata termasuk audit hidrasi, RBAC, visual layout, CRUD menu, checkout Tunai/QRIS, dan mode offline kondisional. |
| **Quality Gates** | ESLint, Knip, Dependency Cruiser | `9` / `6.45.1` / `18.7.2` | Menjaga 0 lint error/warning, 0 dead code/unused exports, dan 0 circular dependency. |

---

## 3. Arsitektur Database & Backend Lengkap

Sumber skema tunggal dan otoritatif proyek berada di `supabase/migrations/20261203000000_canonical_warkopnr_schema.sql` dan data awal di `supabase/seed.sql`.

### 3.1 Diagram Hubungan Entitas (ERD)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (on_auth_user_created)"
    PROFILES ||--o{ TRANSACTIONS : "1:N (profile_id, RESTRICT)"
    MENUS ||--o{ MENU_VARIANTS : "1:N (menu_id, RESTRICT)"
    TRANSACTIONS ||--|{ TRANSACTION_ITEMS : "1:N (transaction_id, RESTRICT)"
    MENUS ||--o{ TRANSACTION_ITEMS : "1:N (menu_id, RESTRICT)"
    MENU_VARIANTS ||--o{ TRANSACTION_ITEMS : "1:N nullable (variant_id, RESTRICT)"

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

### 3.2 Skema 5 Tabel Publik, 2 ENUM, Indeks, & Constraints

1. **Custom ENUMs:**
   - `public.app_role`: `'owner'`, `'kasir'`
   - `public.payment_method`: `'tunai'`, `'qris'`
2. **`public.profiles`:** `id` (`UUID PK`, FK `auth.users(id) ON DELETE CASCADE`), `display_name` (`VARCHAR(100) NOT NULL DEFAULT ''`), `role` (`app_role NOT NULL DEFAULT 'kasir'`), `is_active` (`BOOLEAN NOT NULL DEFAULT TRUE`). Indeks: `idx_profiles_role_active`.
3. **`public.menus`:** `id` (`UUID PK`), `name` (`VARCHAR(100) NOT NULL`, cek tidak kosong), `category` (`VARCHAR(50) NOT NULL`, cek tidak kosong), `price` (`NUMERIC(12,2) >= 0`), `stock` (`INT >= 0`, default `0`), `image_path` (`VARCHAR(255)`), `is_active` (`BOOLEAN DEFAULT TRUE`), `description` (`TEXT`). Indeks: `idx_menus_active`, `idx_menus_category`, `idx_menus_category_active`.
4. **`public.menu_variants`:** `id` (`UUID PK`), `menu_id` (`UUID FK -> menus(id) ON DELETE RESTRICT`), `name` (`VARCHAR(100) NOT NULL`), `price` (`NUMERIC(12,2) > 0 AND <= 9999999999.99`), `is_active` (`BOOLEAN DEFAULT TRUE`). Indeks unik: `uq_menu_variants_menu_id_lower_name (menu_id, lower(btrim(name)))`, serta `idx_menu_variants_menu_id` dan `idx_menu_variants_active`.
5. **`public.transactions`:** `id` (`UUID PK`), `profile_id` (`UUID FK -> profiles(id) ON DELETE RESTRICT`), `transaction_code` (`VARCHAR(50) UNIQUE NOT NULL`), `transaction_time` (`TIMESTAMPTZ DEFAULT NOW()`), `total_amount` (`NUMERIC(12,2) >= 0`), `payment_method` (`payment_method NOT NULL`), `cash_received` (`NUMERIC(12,2)`), `change` (`NUMERIC(12,2)`), `qris_image_path` (`VARCHAR(255)`).
   - **Constraint Integritas `transactions_payment_integrity_check`:**
     - Bila `'qris'`: `qris_image_path` wajib non-empty, `cash_received IS NULL`, `change IS NULL`.
     - Bila `'tunai'`: `qris_image_path IS NULL`, `cash_received >= total_amount`, `change = (cash_received - total_amount)`.
   - Indeks: `idx_transactions_profile_id`, `idx_transactions_payment_method`, `idx_transactions_time (DESC)`, `idx_transactions_profile_time`.
6. **`public.transaction_items`:** `id` (`UUID PK`), `transaction_id` (`UUID FK -> transactions(id) ON DELETE RESTRICT`), `menu_id` (`UUID FK -> menus(id) ON DELETE RESTRICT`), `variant_id` (`UUID FK -> menu_variants(id) ON DELETE RESTRICT`, nullable), `menu_name_snapshot` (`VARCHAR(100)`), `variant_name_snapshot` (`VARCHAR(100)`), `unit_price` (`NUMERIC(12,2) >= 0`), `quantity` (`INT > 0`), `subtotal` (`NUMERIC(12,2) GENERATED ALWAYS AS (unit_price * quantity::NUMERIC) STORED`), `notes` (`TEXT`, cek non-blank bila non-null). Indeks: `idx_transaction_items_transaction_id`, `idx_transaction_items_menu_id`, `idx_transaction_items_variant_id`.

### 3.3 Trigger, Helper Functions, & 4 Stored Procedure (RPC)

- **Helpers & Trigger:**
  - `public.current_user_role()` (`STABLE SECURITY DEFINER`, `search_path = ''`): Mengembalikan role user aktif dari `profiles`.
  - `public.is_owner()` (`STABLE SECURITY DEFINER`, `search_path = ''`): Mengembalikan boolean apakah `auth.uid()` adalah Owner aktif.
  - `public.handle_new_auth_user()` + Trigger `on_auth_user_created` (`AFTER INSERT ON auth.users`): Menyisipkan profil baru otomatis dengan role `'kasir'`.
- **4 RPC Inti:**
  1. **`create_pos_transaction(p_payment_method, p_items, p_cash_received, p_qris_image_path, p_transaction_code, p_transaction_id, p_transaction_time)`** (`SECURITY DEFINER`):
     - Memvalidasi user aktif & role (`'kasir'` / `'owner'`), maksimal item 100 baris, kuantitas `1..999`, waktu transaksi tidak > 15 menit di masa depan, serta anti-duplikasi tuple `(menu_id, variant_id, notes)` dalam satu keranjang.
     - Untuk `'qris'`, memvalidasi path berpola `^<uid>/<namafile>.(jpg|jpeg|png|webp)$` dan memverifikasi keberadaan file fisik di `storage.objects` bucket `qris-proofs`.
     - Melakukan **Row-Level Locking deterministik (`ORDER BY id ASC FOR UPDATE`)** pada `menus` terlebih dahulu lalu `menu_variants` untuk mencegah deadlock.
     - Memastikan menu aktif, varian aktif/wajib dipilih sesuai kondisi menu, harga satuan cocok dengan harga master server, stok cukup, lalu mengurangi `menus.stock`, menghitung kembalian otomatis, dan menyisipkan `transactions` + `transaction_items`.
     - Kode error bisnis kustom memakai prefix `WN001` s.d. `WN039`.
  2. **`admin_manage_menu_variant(p_action, p_menu_id, p_variant_id, p_name, p_price, p_is_active)`** (`SECURITY DEFINER`, Owner-only):
     - Mengunci baris induk di `menus` (`FOR UPDATE`), lalu mengeksekusi aksi `'create'`, `'update'`, `'toggle_active'`, atau `'delete'` (menolak hapus bila varian pernah direferensikan di `transaction_items`, `ERRCODE = 'WN036'`).
  3. **`admin_adjust_menu_stock(p_menu_id, p_delta)`** (`SECURITY DEFINER`, Owner-only):
     - Mengunci baris menu (`FOR UPDATE`), memastikan `stock + p_delta >= 0` (`ERRCODE = 'WN031'`), dan mengembalikan stok terbaru.
  4. **`get_sales_recap(p_start_time, p_end_time)`** (`STABLE SECURITY INVOKER`):
     - Karena `SECURITY INVOKER`, kueri otomatis tunduk pada RLS `transactions` (Owner mendapat rekap global; Kasir hanya rekap miliknya). Mengembalikan `total_transactions`, `total_sales`, `tunai_count`, `tunai_total`, `qris_count`, `qris_total`, `average_per_receipt`, `total_items_sold`, dan `top_menus` (limit 10).

### 3.4 RLS Policies, Storage Buckets, & Seed Data
- **Principle of Least Privilege Table Grants:** Role `authenticated` hanya diberi `SELECT` pada `profiles`, `menu_variants`, `transactions`, `transaction_items` (semua write transaksi & varian wajib via RPC), serta `SELECT, INSERT, UPDATE` pada `menus`.
- **RLS Rules:**
  - `profiles_select_policy`: `(id = auth.uid()) OR is_owner()`.
  - `menus_select_policy`: `(is_active IS TRUE) OR is_owner()`. `menus_insert_owner` & `menus_update_owner`: `is_owner()`.
  - `menu_variants_select_policy`: varian aktif milik menu aktif, atau `is_owner()`.
  - `transactions_select_policy` & `transaction_items_select_policy`: milik sendiri (`profile_id = auth.uid()`) atau `is_owner()`.
- **Storage Buckets:**
  - `menu-images` (`public: true`): Baca publik, tulis/hapus khusus Owner.
  - `qris-proofs` (`public: false`): Upload terbatas ke folder UID pengunggah untuk role `'kasir'`/`'owner'`; baca hanya untuk Owner atau pengunggah aslinya. Akses tampilan di `/transaksi` memakai Signed URL berdurasi 300 detik.
- **Seed Data (`supabase/seed.sql`):** Memuat **60 menu** (56 menu aktif resmi di 6 kategori: 21 Minuman Es, 9 Kopi, 8 Minuman Panas, 7 Nasi, 7 Mie, 4 Snack + 4 menu uji legacy) dan **54 varian**, serta akun uji Owner dan Kasir untuk pengujian lokal/E2E.

### 3.5 Kontrak Server Actions & Services
- **Server Actions (`src/app/actions/`):**
  - `auth.js`: `getCurrentUserWithProfile()` dibungkus React `cache()` untuk deduplikasi query per SSR request (menangani error refresh token basi diam-diam mengembalikan `{ user: null, profile: null }` tanpa spam `[APP ERROR]`), `loginAction(prevState, formData)` (validasi input, sign in, verifikasi `profiles`, cek `is_active` & `role`, mengembalikan `{ success, redirectTo, role, displayName, timestamp }` untuk modal animasi login), dan `logoutAction()` (sign out + hapus seluruh cookie `sb-*` & `-auth-token` + `revalidatePath("/", "layout")`).
  - `checkout.js`: `processCheckoutAction(payload)` -> validasi user/role/items/tunai/qris lalu panggil `create_pos_transaction`.
  - `menu.js`: `createMenuAction`, `updateMenuAction`, `toggleMenuStatusAction`, `updateMenuStockAction`, `manageVariantAction` (semua dijaga `verifyOwnerAccess` + `revalidatePath("/menu")` & `"/pos"`).
  - `rekap.js`: `getRekapData(param)` & `getRekapDataAction(options)` (menggunakan `getCurrentUserWithProfile()` ter-cache dan `JAKARTA_DATE_FORMATTER` di level modul; mendukung periode `'daily'`, `'weekly'`, `'monthly'`, dan `'custom'` rentang tanggal WIB UTC+7; memadukan query transaksi + `get_sales_recap`).
  - `transaction.js`: `getAllTransactions({ startDate, endDate })` & `getQrisProofUrlAction(imagePath)` (khusus Owner, menghasilkan Signed URL 300 detik).
- **Services (`src/services/`):**
  - `dashboard.js` (`getDashboardData()`): Menjalankan 2 query paralel (5 transaksi terakhir `.limit(5)` + statistik kolom numerik dengan pagination chunking kelipatan `PAGE_SIZE = 1000` baris agar melampaui limit default PostgREST tanpa memboroskan bandwidth).
  - `menu.js`: `getActiveMenus()` (menu & varian aktif untuk `/pos`) dan `getAllMenusForOwner()` (seluruh menu & varian terurut harga untuk `/menu`).

---

## 4. Fitur Tersembunyi: Hidden Offline-Sync Engine & PWA Architecture

Meskipun aplikasi dipresentasikan di UI publik sebagai sistem **Online Real-Time** sesuai skema database terbaru, codebase menyimpan mesin **Offline-First Synchronization Engine** lengkap yang aman dan siap diaktifkan kapan saja.

### 4.1 Mekanisme Feature Flag (`src/lib/config/features.js`)
```javascript
export const ENABLE_OFFLINE_SYNC =
  process.env.NEXT_PUBLIC_ENABLE_OFFLINE_SYNC === "true";
```
- **Default (`false`):** Seluruh badge status antrean offline dan tombol sinkronisasi manual di `POSLayout` disembunyikan dari kasir, sementara `CheckoutModal` mewajibkan `isOnline === true` saat pembayaran. Mode pada `HelpGuideModal` dan `SystemSyncInfo` tampil sebagai `"Online Real-Time · Atomic RPC"`.
- **Cara Mengaktifkan:** Set `NEXT_PUBLIC_ENABLE_OFFLINE_SYNC=true` pada `.env.local` lalu restart server.
- **Alasan Lulus Knip (0 Unused):** Seluruh modul offline (`db.js`, `network.js`, `sync-engine.js`, `use-network-sync.js`, `sync-queue-modal.js`, `service-worker-register.js`) tetap diimpor dan dipanggil secara kondisional oleh `POSLayout`, `CheckoutModal`, dan `RootLayout`, sehingga zero dead code menurut Knip dan aman untuk rollback/aktivasi instan.

### 4.2 Lapisan Persistensi IndexedDB (`src/lib/offline/db.js`)
Database browser bernama **`WarkopNR_POS_DB` (versi 1)** berisi 3 Object Store:
1. **`menus` (`keyPath: "id"`, indeks `is_active`, `name`):** Menyimpan snapshot katalog menu & varian serta mengurangi estimasi `stock` secara lokal saat transaksi offline disimpan (`saveOfflineTransaction`).
2. **`sync_queue` (`keyPath: "transaction_id"`, indeks `sync_status`, `created_at`, `cashier_id`):** Menyimpan snapshot lengkap transaksi offline dengan status lifecycle: `'pending'` | `'processing'` | `'synced'` | `'conflict'` | `'failed'`.
3. **`sync_metadata` (`keyPath: "key"`):** Menyimpan `last_menu_sync` dan `last_transaction_sync`.
- **Persistent Storage Protection:** Saat DB dibuka, `requestPersistentStorage()` memanggil `navigator.storage.persist()` di latar belakang untuk mencegah pembersihan otomatis oleh peramban.
- **Identity Scoping & Recovery:** `getPendingTransactions(cashierId)`, `getAllQueueTransactions(cashierId)`, dan `getQueueSummary(cashierId)` mendukung filter kasir; `recoverSyncingTransactions()` memulihkan record yang terjebak `'processing'`/`'syncing'` akibat crash/tab tertutup menjadi `'pending'`; `retryQueueTransaction(id)` mereset status `'failed'` untuk dicoba ulang manual tanpa mengubah UUID asli.

### 4.3 Dual-Layer Network Probe (`src/lib/offline/network.js`)
- `checkSupabaseHealth(timeoutMs = 3500, force = false)` memisahkan status Wi-Fi/LAN lokal (`navigator.onLine`) dari keterjangkauan server Supabase aktual dengan melakukan ping `GET <SUPABASE_URL>/auth/v1/health` (*anti captive portal*).
- Dilengkapi debouncing/cache TTL **4000ms** (`HEALTH_CACHE_TTL_MS`) untuk mencegah spam ping berulang.

### 4.4 Sync Engine & Cross-Tab Concurrency Lock (`src/lib/offline/sync-engine.js`)
`syncPendingTransactions()` mengeksekusi antrean secara serial **FIFO** (*First-In, First-Out*) dengan jaminan keamanan:
1. **Cross-Tab Mutex (`runWithSyncLock`):**
   - **Mekanisme Utama:** **Web Locks API** (`navigator.locks.request("warkopnr_pos_sync_queue", { ifAvailable: true })`). Tab lain yang mencoba sinkronisasi bersamaan langsung mengembalikan `{ status: "locked_by_other_tab" }`.
   - **Fallback Mechanism:** Storage Lock di `localStorage` (`warkopnr_pos_tab_lock_v2`) dengan token pemilik unik `ownerId`, TTL **25 detik** (`FALLBACK_TTL_MS`), dan **Lease Heartbeat setiap 5 detik** (`HEARTBEAT_INTERVAL_MS`). Hanya pemilik lock sah (`finalLock.ownerId === myOwnerId`) yang diizinkan melepas lock pada blok `finally`.
2. **Crash Recovery dalam Lock:** `recoverSyncingTransactions()` hanya dipanggil setelah lock berhasil dikuasai.
3. **Strict Cashier Identity Binding:** Sebelum mengirim satu pun item antrean, engine memverifikasi langsung `supabase.auth.getUser()`. Item dengan `cashier_id` kosong ditandai `'conflict'` tanpa dikirim; item milik kasir lain dilewati utuh (`skippedOtherCashier`) tanpa dimodifikasi.
4. **Retry & Conflict Classification:**
   - Kegagalan jaringan/timeout menerapkan **exponential backoff** (`calculateBackoffMs`: `min(30000, 1000 * 2^retryCount)`), berhenti hingga `MAX_SYNC_RETRIES = 5` sebelum berstatus `'failed'`.
   - Penolakan bisnis server (stok habis, varian nonaktif, perbedaan harga) langsung ditandai `'conflict'` tanpa menghapus data payload lokal agar bisa ditinjau kasir di `SyncQueueModal`.

### 4.5 Hook React, Queue Modal, & Service Worker (`warkopnr-v5`)
- **`src/hooks/use-network-sync.js`:** Menggunakan `useSyncExternalStore` terhadap event `online`/`offline` agar bebas *hydration mismatch* saat SSR, mendengarkan event `visibilitychange` dan `TRIGGER_BACKGROUND_SYNC` dari Service Worker, serta menjaga `refreshSummary` dan `triggerSync`.
- **`src/components/pos/sync-queue-modal.js`:** Dialog inspeksi antrean per kasir (filter *Semua*, *Menunggu*, *Konflik*, *Gagal*, *Tersinkron*), status *Persistent Storage*, rincian error, dan tombol *Coba Lagi (Retry)*.
- **`public/sw.js` (`warkopnr-v5`) & `src/components/pwa/service-worker-register.js`:**
  - Di mode `development`, `ServiceWorkerRegister` meng-unregister semua worker & menghapus seluruh Cache Storage guna mencegah *stale chunk* Turbopack.
  - Di `production`, `public/sw.js` menerapkan **Strict Security Boundaries**: dilarang meng-cache HTML navigasi terautentikasi (`/pos`, `/`), payload RSC (`_rsc`, `.rsc`), rute auth/API, maupun mutasi non-GET. Hanya melakukan *CacheFirst* pada aset statis publik (`/_next/static/*`, font, ikon, `/manifest.json`, `/offline.html`), serta menyediakan fallback navigasi `/offline.html` bila jaringan terputus total dan meneruskan event Background Sync (`pos-sync-queue`) ke klien aktif.

---

## 5. Mode Hybrid, Proxy Resilience & Diagnostik Terminal

### 5.1 Hybrid Development Launcher (`scripts/dev-hybrid.mjs`)
Dijalankan lewat `npm run dev` (`node scripts/dev-hybrid.mjs`):
- Membaca konfigurasi dari `.env.local` dan mem-ping `<localUrl>/auth/v1/health` dengan batas tunggu **1000ms** (`HEALTH_TIMEOUT_MS`).
- **4 Cabang Eksekusi:**
  1. `npm run docs` (`--docs` / `--info`): Mencetak status environment, database, tabel rute RBAC, daftar perintah NPM, dan checklist deploy tanpa menyalakan Next.js.
  2. `npm run dev:cloud` (`--cloud`): Memaksa `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` memakai `CLOUD_SUPABASE_URL` / `CLOUD_SUPABASE_ANON_KEY`.
  3. **Docker Lokal ON (`health.alive === true`):** Meluncurkan `next dev` terhubung ke container Supabase lokal.
  4. **Docker Lokal OFF (`health.alive === false`):** Otomatis beralih ke Supabase Cloud bila kredensial cloud tersedia; bila tidak, masuk **Safe/Offline Mode** agar halaman `/login` tetap terbuka cepat tanpa crash.

### 5.2 Resilient Edge Proxy (`src/proxy.js`, `src/lib/supabase/proxy.js`, & `tunnel.js`)
- **Matcher (`src/proxy.js`):** Menerapkan proxy sesi ke seluruh rute dinamis sambil mengecualikan `_next/static`, `_next/image`, `favicon.ico`, `sw.js`, `manifest.json`, `offline.html`, dan file gambar.
- **Fast-Path `/login` & Rute Terproteksi Tanpa Cookie:** Jika pengguna mengakses `/login` tanpa cookie `sb-*`, proxy langsung meloloskan respons (`NextResponse.next`) tanpa menghubungi server Auth. Sebaliknya, jika mengakses rute terproteksi tanpa cookie `sb-*`, proxy langsung mengarahkan ke `/login` tanpa round-trip jaringan.
- **Fail-Fast Timeout (`2500ms`):** Baik `withTimeout()` maupun `createFetchWithTimeout()` membatasi panggilan Supabase Auth dan query `profiles` maksimal 2,5 detik sehingga aplikasi tidak menggantung ketika backend lokal mati.
- **Pembersihan Otomatis Cookie Basi (`clearSupabaseAuthCookies`):** Saat `getUser()` melempar/mengembalikan `refresh_token_not_found` atau `invalid_refresh_token`, proxy mencatat 1 baris ringkas `[RUNTIME WARN]` (tanpa stack trace mentah `AuthApiError`), lalu menghapus seluruh cookie berawalan `sb-` atau mengandung `-auth-token` (`maxAge: 0, path: "/"`) baik pada respons `/login` maupun `NextResponse.redirect("/login")`.
- **RBAC Edge Redirect:** Rute `OWNER_ONLY_ROUTES` (`["/", "/menu", "/transaksi"]`) mengarahkan role selain `'owner'` ke `/pos`. User aktif yang membuka `/login` diarahkan ke `/` (Owner) atau `/pos` (Kasir). Akun tanpa profil (`error=unauthorized`) atau nonaktif (`error=inactive`) dikembalikan ke `/login` disertai penghapusan cookie sesi.
- **Dukungan Localtunnel (`scripts/tunnel-supabase.mjs` & `src/lib/supabase/tunnel.js`):** Skrip `npm run tunnel:db` mengecek kesehatan Supabase lokal (`127.0.0.1:54321`), menjalankan `npx --yes localtunnel --port 54321 --subdomain <LOCALTUNNEL_SUBDOMAIN|warkopnr-pos-db>`, dan menampilkan URL publik + tunnel password untuk pengujian preview Netlify. Seluruh klien Supabase (`client.js`, `server.js`, `proxy.js`) dan probe `network.js` otomatis menyuntikkan header `bypass-tunnel-reminder: "true"` bila URL mengandung `.loca.lt`, serta `next.config.mjs` mengizinkan domain `**.loca.lt` pada `images.remotePatterns`.

### 5.3 Structured Logger, Error Boundaries, & Security Headers
- **Structured Logger (`src/lib/utils/logger.js`):** Tanpa dependency eksternal; mencetak log dengan timestamp WIB (`[CONFIG WARN]`, `[RUNTIME WARN]`, `[APP ERROR]`).
- **Error, Loading, & 404 Boundaries:** `src/app/(authenticated)/loading.js` (kerangka shimmer Coklat Klasik untuk respons navigasi instan <50ms), `src/app/error.js` (Client Error Boundary dengan tombol reset & logAppError), dan `src/app/not-found.js` (halaman 404 Coklat Klasik).
- **Security Headers & Images (`next.config.mjs`):** `devIndicators: false`, `poweredByHeader: false`, `cacheComponents: true`, `partialPrefetching: true`, `images.remotePatterns` (`**.loca.lt`, `**.supabase.co`, `127.0.0.1:54321`, `localhost:54321`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, dan `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.

---

## 6. Alur Halaman, Sistem UI & Motion Architecture

### 6.1 Alur Halaman & Fitur Lengkap
- **Global Entry Splash Screen (`src/components/ui/app-splash-screen.js` di `src/app/layout.js`):** Gerbang pembuka global (`z-[9999]`, `fixed inset-0`) yang tampil paling pertama saat tab baru dibuka pada rute mana pun (`/login` maupun `/`, `/pos`, `/menu`, `/rekap`, `/transaksi`). Memulai dari `phase = "visible"` agar identik SSR/CSR (0 hydration mismatch), mengunci `document.body.style.overflow = "hidden"` serta memblokir kebocoran `Enter`/`Space`/`Tab` ke elemen di bawahnya, menjalankan animasi cangkir kopi SVG selama `2600ms` + transisi keluar `450ms` (atau cepat `220ms` via tombol *"Lewati"*), menandai `sessionStorage` (`warkopnr_app_splash_done = "1"`) agar navigasi internal tab yang sama tidak mengulang splash, serta langsung unmount total (`return null`). Direset ulang oleh `LogoutButton` & `MobileBottomNav` sebelum `window.location.assign("/login")`.
- **`/login` (`src/app/login/page.js`, `src/components/auth/login-form.js`):** Bingkai `LogoNR.jpg` dengan ring `#DEB887`, peringatan koneksi DB terputus, validasi login, `StatusFeedbackModal` error dengan tombol *"Coba Lagi"*, dan `StatusFeedbackModal` sukses selama ~750ms sebelum `router.replace()` agar `<Activity>` `cacheComponents` Next.js 16 tidak meninggalkan portal modal tetap terbuka pasca-navigasi.
- **`/` (`src/app/(authenticated)/page.js`):** Dashboard Owner dengan `DashboardHeader`, `SummaryCards` (4 KPI), `MixedSalesChart` (SVG Bar + Line + hover tooltip), `PaymentComparison` (Tunai vs QRIS + rata-rata struk), `RecentTransactions` (5 transaksi terakhir + tautan ke `/transaksi`), `DashboardEmptyState`, dan `SystemSyncInfo` (accordion tertutup / *minimized* secara default agar presentasi Dashboard tetap bersih dan fokus bisnis).
- **`/menu` (`src/app/(authenticated)/menu/page.js`):** `MenuManager` (handler `useCallback`, ref timer cleanup, pencarian teroptimasi, foto produk `loading="lazy" decoding="async"`) dengan 4 statistik ringkas, filter kategori/stok/status/cari, `MenuFormModal` (7 field + upload gambar ke `menu-images`), `VariantManagerModal` (`admin_manage_menu_variant`), tombol stok cepat `+/-` (`admin_adjust_menu_stock`) dengan toast, konfirmasi nonaktifkan menu, dan `StatusFeedbackModal`.
- **`/pos` (`src/app/(authenticated)/pos/page.js`):** Paralel `Promise.all([getCurrentUserWithProfile(), getActiveMenus()])`, lalu `POSLayout` 2 kolom (`65%` katalog / `35%` keranjang) dengan sinkronisasi stok **Supabase Realtime (`postgres_changes`)** + polling fallback 15 detik khusus saat tab aktif (`document.visibilityState === "visible"`), lookup `Map` (`O(1)`) pada `effectiveCart`, `MenuSearch` (6 kategori resmi), `MenuCatalog`/`MenuCard` (`React.memo`), `VariantModal`, `CartPanel`/`CartItem`/`CartMobileDrawer`, `CheckoutModal` (Tunai auto-kembalian & quick-cash + QRIS wajib upload ke `qris-proofs` + preview `loading="lazy"`), `ReceiptModal` (animasi selebrasi + print thermal 58mm/80mm), serta `SyncQueueModal` (jika `ENABLE_OFFLINE_SYNC=true`).
- **`/rekap` (`src/app/(authenticated)/rekap/page.js`):** Paralel `Promise.all([getCurrentUserWithProfile(), getRekapData()])`, lalu `RekapView` (`WIB_DATE_FORMATTER` & `WIB_TIME_FORMATTER` di level modul) dengan 4 tab periode WIB (*Harian*, *Mingguan*, *Bulanan*, *Rentang Tanggal*), tombol *Refresh*, grafik SVG adaptif harian vs periode, proporsi Tunai vs QRIS, peringkat Menu Terlaris, tabel detail transaksi yang dapat di-*expand*, serta ekspor **PDF A4** & **Excel (3 sheet)** disertai `StatusFeedbackModal`.
- **`/transaksi` (`src/app/(authenticated)/transaksi/page.js`):** `TransactionsView` khusus Owner (`WIB_DATE_FORMATTER` di level modul, handler `useCallback`, gambar bukti `loading="lazy" decoding="async"`) dengan preset tanggal WIB (*Semua*, *Hari Ini*, *7 Hari Terakhir*, *Bulan Ini*, *Kustom*), pencarian, filter metode, kolom Tunai/Kembalian, detail modal item, dan lightbox **Bukti QRIS** berfitur zoom (`1x`, `1.5x`, `2x`) menggunakan Signed URL 5 menit.
- **Layout Persisten (`src/components/layout/`):** `DashboardShell` (membungkus konten `<main>` ber-`key={pathname}` dengan `.animate-route-enter`), `AppSidebar` (`240px` fixed desktop, `prefetch={true}`), `AppHeader` (Live Clock WIB `useSyncExternalStore`, tombol Panduan `?` -> `HelpGuideModal`, status Online, badge peran `OWNER`/`KASIR`), `MobileDrawer` (`prefetch={true}`), `MobileBottomNav` (`prefetch={true}`), dan `LogoutButton` (reset `body.style.overflow`, hapus flag splash, dan `window.location.assign("/login")` guna membersihkan total Router Cache pasca-logout).

### 6.2 Sistem Tema & Koreografi Animasi (`src/app/globals.css`)
- **Palet Warna Coklat Klasik:** `#FDFBF7` (latar lembut), `#FFFFFF` (permukaan kartu glassmorphism), `#DEB887` (Burlywood border & aksen), `#8B5E34` (Coklat utama/tombol), `#2C1D11` & `#6B4F35` (teks kontras tinggi). Angka finansial memakai `tabular-nums`.
- **Token & Class Animasi Pure CSS GPU-Accelerated (tanpa package eksternal):**
  - `.animate-route-enter` / `.animate-page-luxury`: Transisi masuk halaman (`380ms`, `cubic-bezier(0.22, 1, 0.36, 1)`).
  - `.animate-card-swipe`: Swipe kiri-ke-kanan berurutan (`460ms`) dengan `--stagger-index` dan batas aman `Math.min(index, 12)` agar daftar menu panjang tetap responsif terhadap interaksi & E2E test.
  - `.animate-chart-bar` (`scaleY(0->1)` berstagger `--bar-index`), `.animate-chart-line` (`clip-path` kiri-ke-kanan `700ms`), `.animate-progress-fill` (`scaleX(0->1)` `620ms`).
  - `.animate-cart-enter` (panel kanan), `.animate-cart-item-in` (item baru di keranjang), `.animate-cart-drawer-up` (bottom sheet mobile), `.animate-cart-pulse` & `.animate-badge-pop`.
  - **Status Feedback SVG + CSS (`status-feedback-modal.js`):** `.status-svg-circle`, `.status-svg-check`, `.status-svg-cross-1/2` (`stroke-dashoffset` draw), `.status-ring-pulse-success/error`, `.status-sparkle`, `.animate-error-shake`, dan `.animate-progress-shrink`.
  - **Aksesibilitas Wajib:** Seluruh blok di atas otomatis dinonaktifkan secara aman di dalam `@media (prefers-reduced-motion: reduce)`.

---

## 7. Peta Lengkap 100% File Repository

### 7.1 Root Configs, Scripts, & Public Assets
| Path | Kegunaan & Hubungan |
| :--- | :--- |
| `package.json` | Manifest dependency & 14 skrip NPM (`dev`, `dev:local`, `dev:cloud`, `tunnel:db`, `docs`, `build`, `start`, `lint`, `test`, `test:watch`, `test:e2e`, `knip`, `depcruise`, `audit`). |
| `next.config.mjs` | Konfigurasi Next.js 16 (`cacheComponents`, `partialPrefetching`, `images.remotePatterns`, Turbopack CSS rule, `devIndicators: false`, Security Headers). |
| `eslint.config.mjs` | Aturan lint Next.js Core Web Vitals (`globalIgnores`: `.next/**`, `out/**`, `build/**`, `.agents/**`). |
| `knip.json`, `.dependency-cruiser.mjs`, `jsconfig.json` | Konfigurasi pemeriksaan dead code, larangan circular dependency pada `src/`, dan alias `@/* -> ./src/*`. |
| `vitest.config.mjs` & `playwright.config.mjs` | Pengaturan test runner unit (`jsdom`) dan E2E browser Playwright. |
| `scripts/dev-hybrid.mjs` & `scripts/tunnel-supabase.mjs` | Launcher mode Hybrid (Docker ON vs Cloud/Safe fallback), output `npm run docs`, serta integrasi `localtunnel` ke port `54321` untuk pengujian Netlify (`npm run tunnel:db`). |
| `public/sw.js`, `public/manifest.json`, `public/offline.html`, `public/images/LogoNR.jpg` | Aset statis, logo & ikon resmi Warkop NR, manifest PWA, halaman fallback offline aman, dan Service Worker `warkopnr-v5`. |

### 7.2 Seluruh 73 File di `src/`
- **Proxy Entry (`1`):** `src/proxy.js`
- **App Shell, Halaman, & Aset App (`12`):** `src/app/favicon.ico`, `globals.css`, `layout.js`, `error.js`, `not-found.js`, `login/page.js`, `(authenticated)/layout.js`, `(authenticated)/loading.js`, `(authenticated)/page.js`, `(authenticated)/menu/page.js`, `(authenticated)/pos/page.js`, `(authenticated)/rekap/page.js`, `(authenticated)/transaksi/page.js` *(13 item di `src/app` di luar `actions/`)*.
- **Server Actions (`5`):** `src/app/actions/auth.js`, `checkout.js`, `menu.js`, `rekap.js`, `transaction.js`.
- **Services (`2`):** `src/services/dashboard.js`, `src/services/menu.js`.
- **Hooks (`1`):** `src/hooks/use-network-sync.js`.
- **Libraries (`14`):** `src/lib/format.js`, `config/features.js`, `constants/categories.js`, `export/excel.js`, `export/pdf.js`, `offline/db.js`, `offline/network.js`, `offline/sync-engine.js`, `supabase/client.js`, `supabase/proxy.js`, `supabase/server.js`, `supabase/tunnel.js`, `utils/logger.js`, `validation/auth.js`.
- **Components (`38`):**
  - `auth/login-form.js` (1)
  - `dashboard/`: `dashboard-empty-state.js`, `dashboard-header.js`, `mixed-sales-chart.js`, `payment-comparison.js`, `recent-transactions.js`, `summary-cards.js`, `system-sync-info.js` (7)
  - `layout/`: `app-header.js`, `app-sidebar.js`, `dashboard-shell.js`, `help-guide-modal.js`, `logout-button.js`, `mobile-bottom-nav.js`, `mobile-drawer.js` (7)
  - `menu/`: `menu-form-modal.js`, `menu-manager.js`, `variant-manager-modal.js` (3)
  - `pos/`: `cart-item.js`, `cart-mobile-drawer.js`, `cart-panel.js`, `checkout-modal.js`, `menu-card.js`, `menu-catalog.js`, `menu-search.js`, `pos-layout.js`, `receipt-modal.js`, `sync-queue-modal.js`, `variant-modal.js` (11)
  - `pwa/service-worker-register.js` (1)
  - `rekap/rekap-view.js` (1)
  - `transactions/transactions-view.js` (1)
  - `ui/`: `app-logo.js`, `app-splash-screen.js`, `modal.js`, `status-feedback-modal.js`, `toast.js` (5)

### 7.3 Database, Dokumentasi, & Suite Pengujian
- **Database (`supabase/`):** `config.toml`, `migrations/20261203000000_canonical_warkopnr_schema.sql`, `seed.sql`, serta folder arsip `backups/`.
- **Dokumentasi & Arsip (`docs/`, `APS/`, `README.md`):** `README.md` di root, `docs/Wodocs.md` (versi online-ready), `docs/docLengkap.md` (master uncensored), laporan akademik Word di `docs/laporan/`, skrip generator di `docs/tools/` (`generate_laporan_word.py`, `requirements.txt`), serta cetak biru & SQL arsip di `APS/`.

---

## 8. Pengujian Otomatis & Standar Kualitas

### 8.1 Unit Tests (`npm run test` — Vitest, 5 Suite, 59 Test Cases)
1. `tests/unit/admin-menu.test.js` (14 test): Validasi form tambah/edit 7 field menu, stok +/-, varian, dan akses RBAC Owner.
2. `tests/unit/offline-sync.test.js` (20 test): Antrean IndexedDB FIFO, exponential backoff (`MAX_SYNC_RETRIES`), Web Locks + fallback lease lock, crash recovery, dan *Strict Cashier Identity Binding*.
3. `tests/unit/pos-cart-and-variants.test.js` (9 test): Penambahan keranjang, disambiguasi item per varian & catatan, serta batas stok.
4. `tests/unit/transaction-validation.test.js` (8 test): Validasi payload Tunai vs QRIS, nominal uang diterima, dan struktur item transaksi.
5. `tests/unit/validation.test.js` (8 test): Normalisasi email (`trim` + `lowercase`), integritas spasi password, panjang maksimal, dan format email login.

### 8.2 End-to-End Tests (`npm run test:e2e` — Playwright, 12 Spec Files)
- `global-splash.spec.js`: Memverifikasi gerbang Global App Splash Screen tampil paling awal baik pada `/login` (belum login) maupun tab baru pada `/` (sesi sudah login), mendukung tombol *"Lewati"*, memulihkan scroll & unmount total, serta tidak mengulang saat navigasi internal dalam tab yang sama.
- `login.spec.js` & `auth-guard.spec.js`: Autentikasi sukses/gagal, penanganan error akun nonaktif/tanpa profil, proteksi redirect proxy.
- `rbac-and-pos.spec.js` & `owner-checkout-and-kasir.spec.js`: Pemisahan akses rute Owner vs Kasir, alur POS keranjang, varian, Tunai, QRIS, struk, dan isolasi rekap kasir.
- `admin-menu.spec.js`: Alur Kelola Menu Owner (tambah/edit menu, varian, penyesuaian stok, konfirmasi nonaktifkan).
- `payment-details-compact.spec.js`: Audit tampilan rincian pembayaran Tunai/Kembalian & bukti QRIS di `/transaksi`.
- `hydration-audit.spec.js`: Audit 0 hydration error dan navigasi App Router persisten tanpa *full page reload*.
- `sidebar-viewport-qa.spec.js`, `visual-audit.spec.js`, `final-qa.spec.js`: Pemeriksaan layout desktop/mobile, tema visual, dan kelengkapan fungsionalitas utama.
- `offline-pos.spec.js`: Pengujian skenario POS offline & antrean IndexedDB yang dilengkapi *conditional skip* otomatis apabila `NEXT_PUBLIC_ENABLE_OFFLINE_SYNC !== "true"`.

### 8.3 Perintah Verifikasi Kualitas Wajib
- `npm run lint` — **0 error, 0 warning**
- `npm run knip` — **0 unused files, exports, dependencies**
- `npm run depcruise` — **0 circular / architectural violations**
- `npm run test` — **59 / 59 Vitest passed**
- `npm run build` — **Next.js 16 Turbopack production build sukses**
- `npm run test:e2e` — **Seluruh skenario Playwright lulus tanpa error**
