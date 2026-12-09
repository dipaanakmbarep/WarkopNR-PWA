# ARSITEKTUR TEKNIS & ALUR INTI SISTEM (`03`)

Dokumen ini merinci seluruh arsitektur backend, keamanan RBAC, hybrid launcher, diagnosa terminal, kontrak Server Actions & Services, strategi **Hidden Offline-Sync Feature Flag**, konfigurasi PWA, serta utilitas inti pada **Warkop NR POS PWA**.

---

## 1. Autentikasi, RBAC & Resilient Edge Proxy

### A. Konvensi Proxy Next.js 16 (`src/proxy.js` & `src/lib/supabase/proxy.js`)
- Entry point berada di `src/proxy.js` yang mengekspor fungsi `async function proxy(request)` dan memanggil `updateSession(request)`.
- **`config.matcher`:**
  ```text
  /((?!_next/static|_next/image|favicon.ico|sw.js|manifest.json|offline.html|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)
  ```
- **Pembatasan Rute (`OWNER_ONLY_ROUTES`):**
  ```javascript
  const OWNER_ONLY_ROUTES = ["/", "/menu", "/transaksi"];
  ```
  - Rute `/pos` dan `/rekap` dapat diakses oleh role `owner` **dan** `kasir`.
- **Fast-Path `/login` (Anti-Hang Saat Docker/DB Mati):**
  - Memeriksa apakah cookie request memiliki nama berawalan `sb-`.
  - Jika `url.pathname === "/login"` **dan** `!hasSupabaseCookie`, fungsi langsung mengembalikan `NextResponse.next({ request })` tanpa memanggil `supabase.auth.getUser()`.
- **Timeout Fail-Fast (`AUTH_TIMEOUT_MS = 2500`):**
  - Custom `global.fetch` membungkus `AbortSignal.timeout(2500)` (digabungkan dengan `init.signal` via `AbortSignal.any` jika tersedia).
  - Panggilan `supabase.auth.getUser()` dan query `public.profiles` (`select("role, is_active")`) dibungkus `withTimeout(..., 2500)` menggunakan `Promise.race` dan `try/catch`.
- **Penanganan Error Koneksi (`isConnectionError`):**
  - Mendeteksi `AuthRetryableFetchError`, `AbortError`, `TimeoutError`, `fetch failed`, `network`, `timeout`, `aborted`, atau `ECONNREFUSED`.
  - Mencatat warning via `logRuntimeWarn("supabase/proxy", ...)`.
  - Jika di `/login`: tetap merender halaman `/login`.
  - Jika di rute terproteksi: redirect aman ke `/login?connection=offline`.
- **Penanganan Akun Invalid & Redirect Login:**
  - **Tanpa profil (`!profile` / orphaned user):** Redirect ke `/login?error=unauthorized` sambil menghapus cookie `*-auth-token` & `sb-*`.
  - **Akun nonaktif (`profile.is_active === false`):** Redirect ke `/login?error=inactive` sambil menghapus cookie sesi.
  - **User aktif membuka `/login`:** Redirect otomatis ke `/pos` (`kasir`) atau `/` (`owner`).
  - **Kasir membuka `OWNER_ONLY_ROUTES`:** Redirect ke `/pos`.

### B. Server-Side Guards (Defense-in-Depth)
- `src/app/(authenticated)/layout.js`:
  - `export const instant = false;` dan `await connection();` di awal komponen server.
  - Memanggil `getCurrentUserWithProfile()`; redirect ke `/login`, `/login?error=unauthorized`, atau `/login?error=inactive` bila gagal.
- Penjaga per halaman:
  - `/` (`src/app/(authenticated)/page.js`): Jika `profile.role === "kasir"`, redirect ke `/pos`.
  - `/menu` & `/transaksi`: Hanya mengizinkan `profile.role === "owner"`, selain itu redirect ke `/pos`.
  - `/pos` & `/rekap`: Mengizinkan `owner` dan `kasir`.

---

## 2. Hybrid Launcher, Dokumentasi CLI & Structured Logger

### A. `scripts/dev-hybrid.mjs` & `npm run docs`
1. **Launcher Hybrid (`npm run dev` / `npm run dev:cloud`):**
   - Membaca versi dari `package.json` serta env dari `.env.local` secara native (`fs.readFileSync`, tanpa library `dotenv`).
   - Melakukan health-check `GET <NEXT_PUBLIC_SUPABASE_URL>/auth/v1/health` (`AbortSignal.timeout(1000)`).
   - Menjalankan `npx next dev` (`shell: true`, meneruskan `SIGINT` & `SIGTERM`) pada 3 mode: **Docker/Supabase Lokal**, **Supabase Cloud Fallback**, atau **Safe/Offline Mode**.
   - Mencetak blok **STATUS OPERASIONAL SISTEM** di terminal berisi Mode Koneksi, status Env, status Auth/DB, status **Offline-Sync** (`OFF (Online Real-Time · Atomic RPC)` vs `ON`), ringkasan rute `Owner` (`/ | /menu | /rekap | /transaksi`) & `Kasir` (`/pos | /rekap`), serta petunjuk `npm run docs`.
2. **Dokumentasi Terminal Instan (`npm run docs` / `--docs` / `--info`):**
   - Tanpa menyalakan dev server, memeriksa health Supabase lokal + env config lalu mencetak 4 seksi panduan operasional cepat: Status Environment & Database, Rute & Hak Akses RBAC, Daftar Perintah NPM Penting, dan Checklist Singkat Deploy Produksi.

### B. Structured Terminal Logger (`src/lib/utils/logger.js`)
Zero-dependency logger dengan timestamp zona waktu `Asia/Jakarta` (`YYYY-MM-DD HH:mm:ss WIB`):
- `logConfigWarn(moduleName, message, hint)`: `[<TS>] [CONFIG WARN] [<moduleName>] <message> | Saran: <hint>`.
- `logRuntimeWarn(moduleName, message, detail)`: `[<TS>] [RUNTIME WARN] [<moduleName>] <message> | Detail: <detail>`.
- `logAppError(moduleName, err, suggestion)`: `[<TS>] [APP ERROR] [<moduleName>] <msg> | Saran: <suggestion>`.
- Tidak ada `console.log(` debug mentah di seluruh `src/`.

---

## 3. Kontrak Server Actions & Services

### A. `src/app/actions/auth.js`
| Fungsi | Input & Validasi | Perilaku & Query | Return / Redirect |
| :--- | :--- | :--- | :--- |
| `getCurrentUserWithProfile()` | Tanpa argumen | Panggil `supabase.auth.getUser()`, lalu query `profiles(id, display_name, role, is_active)` | `{ user, profile }` (aman mengembalikan `{ user: null, profile: null }` bila koneksi putus) |
| `loginAction(prevState, formData)` | `validateLoginInput(formData)`: `normalizeEmail` (trim+lowercase), password **TIDAK di-trim**, maks email 255, maks password 128 | `signInWithPassword` -> cek koneksi/rate-limit/unconfirmed -> query `profiles(role, is_active)` -> hanya izinkan role `["owner", "kasir"]` | Return `{ error: "..." }` jika gagal; `redirect("/pos")` (`kasir`) atau `redirect("/")` (`owner`) di luar `try/catch` |
| `logoutAction()` | Tanpa argumen | `supabase.auth.signOut()` dalam `try/catch` | `redirect("/login")` |

### B. `src/app/actions/checkout.js`
- `processCheckoutAction(payload)`:
  - Verifikasi `supabase.auth.getUser()` & `profiles` (`is_active !== false`, `role` termasuk `["owner", "kasir"]`).
  - Validasi `transactionId`, `transactionCode`, `transactionTime`, `paymentMethod` (`"tunai" | "qris"`), dan `items` tidak kosong.
  - Untuk `"tunai"`: wajib `cashReceived >= calculatedTotal` -> dikirim ke `p_cash_received`.
  - Untuk `"qris"`: `p_cash_received` dikirim `null` dan wajib menyertakan `qrisImagePath`.
  - Memanggil RPC atomik:
    ```javascript
    supabase.rpc("create_pos_transaction", {
      p_payment_method: paymentMethod,
      p_items: items,
      p_cash_received: finalCashReceived,
      p_qris_image_path: paymentMethod === "qris" ? qrisImagePath : null,
      p_transaction_code: transactionCode,
      p_transaction_id: transactionId,
      p_transaction_time: transactionTime,
    });
    ```
  - Jika RPC melempar error (termasuk kode duplikat `WN022`), mengekspos `errorCode: rpcError.code || null` bersama pesan ramah.
  - Return `{ success: true, duplicate, transactionId, totalAmount, cashReceived, change, data }` atau `{ success: false, errorCode, error }`.

### C. `src/app/actions/menu.js` (Owner Only via `verifyOwnerAccess`)
- `createMenuAction(payload)` & `updateMenuAction(payload)`:
  - Validasi `name` (1–100 karakter), `category` (wajib slug valid di `POS_CATEGORIES`), `description` (maks 255 karakter, kosong disimpan `null`), `price` (`>= 0` dan `<= 999999999`), `stock` (bilangan bulat `Number.isInteger(stock)` `>= 0`), `image_path`, `is_active`.
  - Mutasi bersih ke `public.menus` tanpa kolom `created_at`/`updated_at`, lalu `revalidatePath("/menu")` & `revalidatePath("/pos")`.
- `toggleMenuStatusAction(menuId)`: Membalik boolean `is_active` pada `public.menus`, `revalidatePath`, return `{ success: true, is_active }`.
- `updateMenuStockAction(menuId, delta)`: Validasi `parsedDelta` integer non-nol lalu memanggil RPC atomik `supabase.rpc("admin_adjust_menu_stock", { p_menu_id: menuId, p_delta: parsedDelta })`, `revalidatePath`, return `{ success: true, stock: rpcResult?.stock }`.
- `manageVariantAction({ action, menuId, variantId, name, price, isActive })`: Validasi `action` (`"create" | "update" | "toggle_active" | "delete"`), memanggil RPC `admin_manage_menu_variant`, `revalidatePath`, return `{ success: true, data: rpcResult }`.

### D. `src/app/actions/rekap.js`
- `getRekapData(param)` & `getRekapDataAction(options)`:
  - Mendukung `periodType`: `"daily" | "weekly" | "monthly" | "custom"` dengan batas WIB `${date}T00:00:00.000+07:00` s.d. `${date}T23:59:59.999+07:00` (auto-swap bila `startDate > endDate`, `isSwapped: true`).
  - Menjalankan query detail `transactions` (kolom `profile_id`, `cash_received`, `change`, relasi `transaction_items` termasuk `variant_name_snapshot` & `notes`, relasi `profiles:profile_id`) **paralel** dengan RPC `supabase.rpc("get_sales_recap", { p_start_time: startIso, p_end_time: endIso })`.
  - **Isolasi Kasir Server-Side:** Jika `userRole === "kasir" && user?.id`, menambahkan filter `.eq("profile_id", user.id)` selain isolasi RLS & `SECURITY INVOKER` pada RPC.
  - Apabila RPC gagal, mencatat warning via `logRuntimeWarn` dan fallback otomatis ke agregasi JS dari list transaksi.
  - Menghitung/mengembalikan `totalCount`, `totalRevenue`, `cashRevenue`, `cashCount`, `qrisRevenue`, `qrisCount`, `totalItemsSold`, `topMenus`, `dailyBreakdown`, dan `transactions`.

### E. `src/app/actions/transaction.js`
- `getAllTransactions({ startDate, endDate } = {})`: Query `transactions` (`profile_id`, `cash_received`, `change`, `qris_image_path`, `transaction_items`, `profiles:profile_id`) dengan filter WIB + auto-swap tanggal bila terbalik.
- `getQrisProofUrlAction(imagePath)`: Verifikasi role `owner`, menghasilkan Signed URL 300 detik dari bucket privat `qris-proofs`.

### F. `src/services/dashboard.js` & `src/services/menu.js`
- `getDashboardData()`: Menjalankan paralel query 5 transaksi terbaru (`profile_id`, `total_amount`, `payment_method`) dan query agregasi (`total_amount, payment_method`, `{ count: "exact" }`) dengan pagination chunking per `1000` baris serta pengelompokan metode `"tunai"` dan `"qris"`.
- `getActiveMenus()` & `getAllMenusForOwner()`: Mengambil kolom `id, name, category, description, price, stock, image_path, is_active` beserta `menu_variants(id, menu_id, name, price, is_active)` (tanpa `created_at`/`updated_at`).

---

## 4. Hidden Offline-Sync Feature Flag & PWA Engine

### A. Strategi Feature Flag (`src/lib/config/features.js`)
- `ENABLE_OFFLINE_SYNC = process.env.NEXT_PUBLIC_ENABLE_OFFLINE_SYNC === "true"` (default: `false` di `.env.example`).
- Ketika `false` (kondisi produksi default sejalan skema online `db_new`):
  - Seluruh elemen UI offline (Network/Sync Status Bar & tombol `SyncQueueModal` di `pos-layout.js`) disembunyikan.
  - `useNetworkSync({ currentUserId, enabled: ENABLE_OFFLINE_SYNC })` menonaktifkan polling IndexedDB & auto-sync antrean namun tetap menjaga health-check konektivitas cloud.
  - `checkout-modal.js` memblokir checkout jika offline (`!ENABLE_OFFLINE_SYNC && !isOnline`) serta menangani error duplikat `WN022` secara ramah.
  - `system-sync-info.js` menampilkan informasi mode **Online Real-Time / Atomic RPC Mode**.
  - Seluruh impor statis ke modul offline tetap dipertahankan pada level modul sehingga **Knip melaporkan 0 unused files/exports**.

### B. Engine Offline-Sync (`src/lib/offline/db.js`, `network.js`, `sync-engine.js`)
- **IndexedDB (`WarkopNR_POS_DB` v1):** Memiliki 3 object stores (`menus`, `sync_queue`, `sync_metadata`) serta `requestPersistentStorage()`.
- **Sinkronisasi Enum & Field:** Payload transaksi offline menggunakan metode default `"tunai"` dan field `cashReceived` (bernilai `null` bila QRIS, nominal uang diterima bila Tunai).
- **Concurrency & Reliability:** Menggunakan `checkSupabaseHealth` (`/auth/v1/health`, TTL cache `4000ms`), `runWithSyncLock` (`navigator.locks` dengan fallback `localStorage` lease TTL `25000ms` & heartbeat `5000ms`), crash recovery `processing` -> `pending`, pemrosesan FIFO, isolasi identitas operator per antrean, exponential backoff (`MAX_SYNC_RETRIES = 5`), dan penandaan status `conflict` bila server menolak stok/menu.

### C. Service Worker (`public/sw.js` `warkopnr-v5`) & Manifest (`public/manifest.json`)
- **Service Worker (`CACHE_VERSION = "warkopnr-v5"`):**
  - Hanya menangani `GET` same-origin; **DILARANG** meng-cache `/login`, `/auth`, `/api/`, Next.js RSC (`_rsc`, header `RSC: 1`, `.rsc`), maupun HTML halaman terautentikasi.
  - Navigasi dokumen (`req.mode === "navigate"`): **Network-Only** dengan fallback ke `/offline.html` statis.
  - Aset statis (`/_next/static/*`, font, ikon, `/manifest.json`, `/offline.html`, `/favicon.ico`, `/globe.svg`): **Cache-First** di produksi, **Network-First** di `localhost`/`127.0.0.1`.
  - Event `sync` (`pos-sync-queue` / `sync-pos-transactions`) mengirim `{ type: "TRIGGER_BACKGROUND_SYNC" }`.
- **Manifest (`public/manifest.json`):** `name: "Warkop NR POS"`, `short_name: "Warkop NR"`, `start_url: "/"`, `scope: "/"`, `display: "standalone"`, `background_color: "#FAF6F0"`, `theme_color: "#8B5E34"`, serta ikon `/images/LogoNR.jpg` dan `/globe.svg`.

---

## 5. Utilitas Inti

1. **Kategori Hybrid (`src/lib/constants/categories.js`):**
   - 6 kategori resmi: `minuman_es`, `kopi`, `minuman_panas`, `nasi`, `mie`, `snack`.
   - `getMenuCategory(menu)` **memprioritaskan kolom `menu.category` dari database** bila cocok dengan salah satu slug `POS_CATEGORIES`, lalu fallback ke `MENU_ID_TO_CATEGORY` (60 UUID), `MENU_NAME_TO_CATEGORY`, dan heuristik kata kunci.
2. **Formatter Deterministik (`src/lib/format.js`):**
   - `formatRupiah(amount)` menggunakan `Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })`.
   - `formatJakartaDate(dateInput)` dan `formatJakartaDateTime(dateInput)` menghitung komponen UTC+7 secara manual agar bebas hydration mismatch antara Node.js SSR dan browser CSR.
3. **Export Generator (`src/lib/export/pdf.js` & `src/lib/export/excel.js`):**
   - **PDF:** `exportRekapToPdf(rekapData)` (A4 portrait, header brand RGB `(139, 94, 52)`, Ringkasan Kinerja, Ringkasan Harian, 5 Menu Terlaris, Rincian Transaksi dengan fallback label `"tunai"`/`"qris"`).
   - **Excel:** `exportRekapToExcel(rekapData)` menghasilkan `.xlsx` 3 sheet (`Ringkasan`, `Detail Transaksi`, `Detail Item`) dengan normalisasi metode pembayaran `"tunai"`/`"qris"`.
