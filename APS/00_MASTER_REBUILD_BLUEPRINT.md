# WARKOP NR POS PWA — MASTER REBUILD BLUEPRINT (`00`)

Dokumen ini adalah cetak biru utama (*Single Source of Truth*) untuk membangun ulang aplikasi **Warkop NR POS PWA** dari nol secara 100% identik—meliputi stack teknologi, aturan arsitektur, skema database kanonikal, pohon direktori aktual, konfigurasi produksi, mode hybrid lokal/cloud, dan prosedur *From Zero to Production*.

---

## 1. Identitas & Aturan Mutlak Proyek

- **Nama Sistem:** Warkop NR POS PWA (`warkopnr-pos` v`0.1.0`)
- **Deskripsi:** Aplikasi kasir internal (*Point of Sale*) dan manajemen operasional Warkop NR berbasis **Progressive Web App (PWA)** dengan arsitektur **Online Real-Time · Atomic RPC** secara default (serta modul hidden Offline-Sync terkelola di balik feature flag `NEXT_PUBLIC_ENABLE_OFFLINE_SYNC=false`).
- **Aturan Mutlak Arsitektur:**
  1. **Framework & Runtime:** Next.js `16.4.6` (App Router + Turbopack, konvensi `src/proxy.js`), React `19.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), Supabase SSR (`@supabase/ssr`).
  2. **Bahasa Pemrograman:** **100% JavaScript murni / JSX (`.js`, `.mjs`) — DILARANG KERAS menggunakan TypeScript (`.ts`, `.tsx`).** Path alias `@/*` dipetakan ke `./src/*` melalui `jsconfig.json`.
  3. **Skema Database Kanonikal (`20261203000000_canonical_warkopnr_schema.sql`):**
     - **ENUM:** `public.app_role` (`'owner'`, `'kasir'`) dan `public.payment_method` (`'tunai'`, `'qris'`).
     - **5 Tabel Inti:**
       - `public.profiles` (`id`, `display_name`, `role`, `is_active` — tanpa `created_at`).
       - `public.menus` (`id`, `name`, `category`, `price`, `stock`, `image_path`, `is_active`, `description` — memiliki kolom `category` slug resmi dan tanpa `created_at`/`updated_at`).
       - `public.menu_variants` (`id`, `menu_id`, `name`, `price`, `is_active` — tanpa `created_at`/`updated_at`).
       - `public.transactions` (`id`, `transaction_code`, `profile_id`, `transaction_time`, `total_amount`, `payment_method`, `cash_received`, `change`, `qris_image_path`).
       - `public.transaction_items` (`id`, `transaction_id`, `menu_id NOT NULL`, `variant_id`, `menu_name_snapshot`, `variant_name_snapshot`, `unit_price`, `quantity`, `subtotal`, `notes`).
     - **4 RPC Atomik:** `admin_adjust_menu_stock`, `admin_manage_menu_variant`, `create_pos_transaction`, dan `get_sales_recap`.
  4. **Kategori Menu Hybrid (DB Slug + Fallback Deterministik):** `public.menus.category` menyimpan slug resmi (`minuman_es`, `kopi`, `minuman_panas`, `nasi`, `mie`, `snack`); `src/lib/constants/categories.js` memprioritaskan `menu.category` dari database lalu fallback ke `MENU_ID_TO_CATEGORY` (60 UUID) dan heuristik nama untuk unit test maupun data parsial.
  5. **Zona Waktu Eksplisit WIB (`Asia/Jakarta`, `UTC+7`):** Seluruh batas tanggal laporan/transaksi menggunakan offset `+07:00` (`00:00:00.000+07:00` s.d. `23:59:59.999+07:00`) dan formatter deterministik SSR/CSR (`src/lib/format.js`).
  6. **Tema Visual:** **Classic Brown Web (`#DEB887` & `#FFFFFF`)** dengan latar putih hangat `#FDFBF7`, aksen primer coklat hangat `#8B5E34`, permukaan sekunder `#FAF6F0`, teks espresso `#2C1D11`, serta cetak struk termal hitam-putih kontras tinggi (`58mm`/`80mm`).
  7. **Efficiency-First & Production Hardening:** Nol dependency tambahan, 0 ESLint error/warning, 0 dead-code (`knip`), 0 circular dependency (`depcruise`), 0 `console.log` debug mentah di `src/`, `devIndicators: false`, `poweredByHeader: false`, dan HTTP security headers aktif.

---

## 2. Tech Stack & Dependensi Aktual (`package.json`)

### A. Production Dependencies (`dependencies`)
```json
{
  "@supabase/ssr": "^0.12.7",
  "@supabase/supabase-js": "^2.119.0",
  "jspdf": "^4.2.1",
  "jspdf-autotable": "^5.0.9",
  "next": "16.4.6",
  "react": "19.3.0",
  "react-dom": "19.3.0",
  "xlsx": "^0.18.5"
}
```

### B. Development Dependencies (`devDependencies`)
```json
{
  "@playwright/test": "^1.65.1",
  "@tailwindcss/turbopack": "4.3.3",
  "@testing-library/dom": "^10.4.2",
  "@testing-library/react": "^16.3.3",
  "dependency-cruiser": "^18.7.2",
  "eslint": "^9",
  "eslint-config-next": "16.4.6",
  "jsdom": "^31.0.1",
  "knip": "^6.45.1",
  "tailwindcss": "4.3.3",
  "vitest": "^5.1.0"
}
```

### C. NPM Scripts (`scripts`)
```json
{
  "dev": "node scripts/dev-hybrid.mjs",
  "dev:local": "next dev",
  "dev:cloud": "node scripts/dev-hybrid.mjs --cloud",
  "docs": "node scripts/dev-hybrid.mjs --docs",
  "build": "next build",
  "start": "next start",
  "lint": "eslint",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "knip": "knip",
  "depcruise": "depcruise --config .dependency-cruiser.mjs src",
  "audit": "npm audit"
}
```

---

## 3. Pohon Direktori Lengkap & Peran File

```text
WarkopNR-Pwa/
├── APS/                                    # Paket dokumentasi & Full Rebuild Kit (00..05)
├── docs/                                   # Panduan recovery DB, deploy checklist, & overview
├── public/
│   ├── images/
│   │   └── LogoNR.jpg                      # Logo resmi Warkop NR (512x512 ikon PWA)
│   ├── globe.svg                           # Ikon PWA fallback SVG
│   ├── manifest.json                       # Manifest PWA (start_url: /, #FAF6F0, #8B5E34)
│   ├── offline.html                        # Halaman fallback offline statis murni tanpa data sesi
│   └── sw.js                               # Service Worker (warkopnr-v5) + Background Sync
├── scripts/
│   └── dev-hybrid.mjs                      # Launcher Hybrid (Lokal/Cloud/Safe) + 'npm run docs'
├── src/
│   ├── proxy.js                            # Entry Middleware/Proxy Next.js 16 (memanggil updateSession)
│   ├── app/
│   │   ├── error.js                        # Error Boundary Client produksi bertema Coklat Klasik
│   │   ├── favicon.ico                     # Favicon aplikasi
│   │   ├── globals.css                     # Tailwind 4 + Token Classic Brown + Shimmer + Thermal @media print
│   │   ├── layout.js                       # Root layout HTML (lang="id", Inter, themeColor #8B5E34, SW)
│   │   ├── not-found.js                    # Halaman 404 Server Component bertema Coklat Klasik
│   │   ├── login/
│   │   │   └── page.js                     # Halaman autentikasi (/login) + Suspense LoginForm
│   │   ├── (authenticated)/
│   │   │   ├── layout.js                   # Server guard sesi & profil aktif + DashboardShell
│   │   │   ├── page.js                     # Dashboard Owner (/) — KPI, Grafik, Payment, 5 Trx Terbaru
│   │   │   ├── menu/page.js                # Halaman Kelola Menu (/menu, Owner Only)
│   │   │   ├── pos/page.js                 # Halaman POS (/pos, Owner & Kasir)
│   │   │   ├── rekap/page.js               # Halaman Rekap Penjualan (/rekap, Owner & Kasir adaptif)
│   │   │   └── transaksi/page.js           # Halaman Semua Transaksi (/transaksi, Owner Only)
│   │   └── actions/
│   │       ├── auth.js                     # getCurrentUserWithProfile, loginAction, logoutAction
│   │       ├── checkout.js                 # processCheckoutAction (RPC create_pos_transaction)
│   │       ├── menu.js                     # CRUD menu (7 field), toggle, stok atomik, manageVariantAction
│   │       ├── rekap.js                    # getRekapData & getRekapDataAction (RPC get_sales_recap + WIB)
│   │       └── transaction.js              # getAllTransactions (WIB range) & getQrisProofUrlAction
│   ├── components/
│   │   ├── auth/
│   │   │   └── login-form.js               # Form login, toggle password, banner ?connection=offline
│   │   ├── dashboard/
│   │   │   ├── dashboard-empty-state.js    # Tampilan kosong saat belum ada transaksi
│   │   │   ├── dashboard-header.js         # Header sapaan operator & tanggal WIB
│   │   │   ├── mixed-sales-chart.js        # Grafik SVG Bar + Line omzet transaksi
│   │   │   ├── payment-comparison.js       # Progress bar & kartu perbandingan Tunai vs QRIS
│   │   │   ├── recent-transactions.js      # Tabel 5 transaksi terakhir (relasi profile_id)
│   │   │   ├── summary-cards.js            # 4 kartu KPI utama (Total, Transaksi, Tunai, QRIS)
│   │   │   └── system-sync-info.js         # Kartu info arsitektur (Online Atomic RPC vs Hidden Flag)
│   │   ├── layout/
│   │   │   ├── app-header.js               # Top bar sticky + tombol '? Panduan' + status & role
│   │   │   ├── app-sidebar.js              # Sidebar tetap 240px desktop (Owner 4 menu, Kasir 2 menu)
│   │   │   ├── dashboard-shell.js          # Shell layout + ToastProvider + animasi route transition
│   │   │   ├── help-guide-modal.js         # Modal Portal Panduan Operasional adaptif sesuai role
│   │   │   ├── logout-button.js            # Tombol Logout kontras merah tegas
│   │   │   ├── mobile-bottom-nav.js        # Navigasi bawah mobile + tombol Keluar kontras tinggi
│   │   │   └── mobile-drawer.js            # Drawer navigasi mobile responsif
│   │   ├── menu/
│   │   │   ├── menu-form-modal.js          # Modal tambah/edit penuh 7 field + unggah/ganti/hapus foto
│   │   │   ├── menu-manager.js             # Katalog Owner, filter, stok cepat +/-, modal konfirmasi nonaktif
│   │   │   └── variant-manager-modal.js    # Modal kelola varian via RPC admin_manage_menu_variant
│   │   ├── pos/
│   │   │   ├── cart-item.js                # Baris item keranjang (varian, catatan, +/- qty, hapus)
│   │   │   ├── cart-mobile-drawer.js       # Tombol floating + bottom sheet keranjang mobile
│   │   │   ├── cart-panel.js               # Panel keranjang desktop + badge pop animasi
│   │   │   ├── checkout-modal.js           # Modal checkout Tunai (kembalian) & QRIS (wajib unggah bukti)
│   │   │   ├── menu-card.js                # Kartu produk katalog POS (indikator stok, varian, kategori)
│   │   │   ├── menu-catalog.js             # Grid responsif daftar kartu menu
│   │   │   ├── menu-search.js              # Input cari menu + filter stok + tab 6 kategori resmi
│   │   │   ├── pos-layout.js               # Orkestrator POS (Realtime, cart, checkout, hidden offline bar)
│   │   │   ├── receipt-modal.js            # Modal struk termal 58mm/80mm + Uang Diterima & Kembalian
│   │   │   ├── sync-queue-modal.js         # Modal antrean sync (aktif bila ENABLE_OFFLINE_SYNC=true)
│   │   │   └── variant-modal.js            # Modal pemilihan varian menu & catatan pesanan (maks 150 char)
│   │   ├── pwa/
│   │   │   └── service-worker-register.js  # Registrasi /sw.js pada client mount
│   │   ├── rekap/
│   │   │   └── rekap-view.js               # View rekap adaptif (Harian/Mingguan/Bulanan/Rentang, Export)
│   │   ├── transactions/
│   │   │   └── transactions-view.js        # View semua transaksi (WIB range, detail Tunai/Kembalian & QRIS)
│   │   └── ui/
│   │       ├── app-logo.js                 # Komponen logo resmi Warkop NR
│   │       ├── modal.js                    # Base Portal Modal (createPortal, scroll lock, Escape close)
│   │       └── toast.js                    # ToastProvider & useToast() floating feedback (3000ms)
│   ├── hooks/
│   │   └── use-network-sync.js             # Hook pemantau koneksi & gated offline sync ({ enabled })
│   ├── lib/
│   │   ├── config/
│   │   │   └── features.js                 # Feature flag ENABLE_OFFLINE_SYNC (default false)
│   │   ├── constants/
│   │   │   └── categories.js               # 6 POS_CATEGORIES + prioritas menu.category DB + fallback 60 UUID
│   │   ├── export/
│   │   │   ├── excel.js                    # Generator Excel 3 sheet via xlsx
│   │   │   └── pdf.js                      # Generator PDF A4 via jspdf + jspdf-autotable
│   │   ├── offline/
│   │   │   ├── db.js                       # Wrapper IndexedDB WarkopNR_POS_DB (menus, sync_queue, sync_metadata)
│   │   │   ├── network.js                  # Health-check /auth/v1/health (anti captive-portal, TTL 4 detik)
│   │   │   └── sync-engine.js              # Engine sync FIFO, Web Locks + LocalStorage Lease, backoff retry
│   │   ├── supabase/
│   │   │   ├── client.js                   # Singleton Browser Supabase client
│   │   │   ├── proxy.js                    # Resilient Edge Proxy (fast-path /login, 2500ms timeout, RBAC)
│   │   │   └── server.js                   # Server Component & Server Action Supabase client (cookies)
│   │   ├── utils/
│   │   │   └── logger.js                   # Logger terminal WIB ([CONFIG WARN], [RUNTIME WARN], [APP ERROR])
│   │   ├── validation/
│   │   │   └── auth.js                     # normalizeEmail & validateLoginInput (password tidak di-trim)
│   │   └── format.js                       # formatRupiah, formatJakartaDate, formatJakartaDateTime
│   └── services/
│       ├── dashboard.js                    # getDashboardData (parallel 5 recent + 1000-row chunked stats)
│       └── menu.js                         # getActiveMenus & getAllMenusForOwner (include category slug)
├── supabase/
│   ├── config.toml                         # Konfigurasi Supabase lokal (Postgres 17, API 54321, Studio 54323)
│   ├── seed.sql                            # Seed master 60 menu (dengan category slug) & 54 varian
│   └── migrations/
│       └── 20261203000000_canonical_warkopnr_schema.sql  # Migrasi kanonikal tunggal
└── tests/
    ├── unit/                               # 5 file Vitest unit test (59 tests)
    └── e2e/                                # 11 file Playwright Chromium E2E specs (31 aktif, 1 conditional skip)
```

---

## 4. Konfigurasi Produksi, Environment & Tooling

### A. Template `.env.example` / `.env.local`
> **KEAMANAN:** Jangan pernah menyimpan secret asli di repository publik atau mengekspos `SUPABASE_SERVICE_ROLE_KEY` ke prefix `NEXT_PUBLIC_`.

```env
# Supabase API Configuration - Lokal (Docker) atau Supabase Cloud (Produksi)
# Untuk deploy produksi (Vercel/VPS), isi URL & Publishable/Anon Key project Supabase Cloud Anda.
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<YOUR_SUPABASE_ANON_KEY>

# Server-only Service Role Key (DILARANG diawali NEXT_PUBLIC_, hanya untuk environment server/backend)
SUPABASE_SERVICE_ROLE_KEY=<YOUR_SERVICE_ROLE_KEY>

# Opsional: Fallback Supabase Cloud saat Docker/Supabase Lokal OFF (Mode Hybrid development)
CLOUD_SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co
CLOUD_SUPABASE_ANON_KEY=<YOUR_CLOUD_ANON_KEY>

# Feature Flag: Sembunyikan UI Offline-Sync secara default (set "true" untuk mengaktifkan)
NEXT_PUBLIC_ENABLE_OFFLINE_SYNC=false
```

### B. `jsconfig.json`
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### C. `next.config.mjs` (Production Hardened)
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
```

### D. `eslint.config.mjs`
```javascript
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
```

### E. `knip.json`
```json
{
  "$schema": "https://unpkg.com/knip@5/overview/jsonconfig.json",
  "entry": [
    "src/app/**/{page,layout,loading,error,not-found,route}.{js,jsx}",
    "public/sw.js",
    "tests/**/*.{test,spec}.{js,jsx}"
  ],
  "project": ["src/**/*.{js,jsx}", "public/**/*.js", "tests/**/*.{js,jsx}"],
  "ignoreExportsUsedInFile": true,
  "ignoreDependencies": ["tailwindcss", "@testing-library/react", "@testing-library/dom"]
}
```

### F. `.dependency-cruiser.mjs`
Melarang ketergantungan sirkular (`no-circular`, severity `error`) dan memperingatkan dependensi usang (`not-to-deprecated`, severity `warn`), dengan `moduleSystems: ["es6", "cjs"]` serta mengecualikan `node_modules`.

### G. `vitest.config.mjs` & `playwright.config.mjs`
- `vitest.config.mjs`: `environment: "jsdom"`, `globals: true`, `include: ["tests/unit/**/*.test.js", "src/**/*.test.js"]`, `exclude: ["node_modules", ".next", "tests/e2e/**"]`, alias `@` -> `./src`.
- `playwright.config.mjs`: `testDir: "./tests/e2e"`, `fullyParallel: true`, `workers: 1`, `reporter: "list"`, `baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000"`, `projects: ["Desktop Chrome"]`, `webServer: process.env.NO_WEBSERVER ? undefined : { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120000 }`.

---

## 5. Langkah Rekonstruksi (*From Zero to Production*)

1. **Inisialisasi Node & Dependencies:**
   ```bash
   npm install
   ```
2. **Menyiapkan Instance Supabase (Lokal atau Cloud):**
   - **Opsi Lokal (Docker):** Jalankan `npx supabase start`, catat `API URL`, `anon key`, dan `service_role key`.
   - **Opsi Cloud:** Buat project baru di Supabase Dashboard dan catat `Project URL`, `anon public key`, dan `service_role key`.
3. **Bangun Ulang Skema Database:**
   - Buka **Supabase SQL Editor** (lokal Studio `http://127.0.0.1:54323` atau Cloud Dashboard).
   - Jalankan seluruh isi file [`01_DATABASE_COMPLETE.sql`](./01_DATABASE_COMPLETE.sql) (100% identik dengan `supabase/migrations/20261203000000_canonical_warkopnr_schema.sql`).
4. **Isi Data Katalog & Akun Awal:**
   - Buat 2 akun di Supabase Auth (`owner@test.com` dan `kasir@test.com`) lalu sesuaikan role di `public.profiles` (`'owner'` dan `'kasir'`) serta jalankan seed master katalog melalui [`02_DATABASE_SEED.sql`](./02_DATABASE_SEED.sql).
   - Pastikan verifikasi SQL melaporkan `60 menus and 54 variants`.
5. **Konfigurasi `.env.local`:**
   - Salin `.env.example` ke `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, serta pastikan `NEXT_PUBLIC_ENABLE_OFFLINE_SYNC=false`.
6. **Cek Diagnostik Terminal & Jalankan Server Development (Hybrid):**
   ```bash
   npm run docs
   npm run dev
   ```
   - `scripts/dev-hybrid.mjs` menampilkan status koneksi Supabase, flag Offline-Sync, daftar rute per role, dan otomatis menjalankan server pada mode Docker Lokal, Cloud Fallback, atau Safe Mode.
7. **Verifikasi Seluruh Gerbang Kualitas (*Production Gate*):**
   ```bash
   npm run lint
   npm run knip
   npm run depcruise
   npm run test
   npm run build
   npm run test:e2e
   ```
8. **Deploy Produksi (Vercel / VPS):**
   - Set environment variables produksi (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_ENABLE_OFFLINE_SYNC=false`).
   - Pastikan migrasi `20261203000000_canonical_warkopnr_schema.sql` dan bucket Storage (`menu-images` publik, `qris-proofs` privat) telah aktif di Supabase Cloud.
   - Jalankan `npm run build && npm run start` (pada VPS) atau deploy otomatis via Vercel.
