# QUALITY GATES, UNIT TESTING & E2E SUITE (`05`)

Dokumen ini merinci standar gerbang kualitas (*Quality Gates*) produksi dan seluruh cakupan pengujian otomatis (**59 Unit Tests** + **11 E2E Spec Files / 32 Skenario**) pada **Warkop NR POS PWA**.

---

## 1. Mandatory Quality Gates (Full Production Gate)

Seluruh perubahan kode maupun hasil rekonstruksi wajib lolos penuh perintah berikut secara berurutan:

| Urutan | Perintah | Tool | Kriteria Kelulusan Terverifikasi |
| :---: | :--- | :--- | :--- |
| **1** | `npm run lint` | ESLint 9 (`eslint-config-next/core-web-vitals`) | **0 errors, 0 warnings** |
| **2** | `npm run knip` | Knip (`knip.json`) | **0 unused files, 0 unused exports, 0 unused dependencies** |
| **3** | `npm run depcruise` | Dependency Cruiser (`.dependency-cruiser.mjs`) | **0 violations** (`119 modules, 203 dependencies cruised`, 0 circular) |
| **4** | `npm run test` | Vitest 5 (`jsdom`, `tests/unit/**/*.test.js`) | **5 test files passed, 59/59 tests passed** |
| **5** | `npm run build` | Next.js 16.4.6 Turbopack (`next build`) | Kompilasi & static generation `/`, `/_not-found`, `/login`, `/menu`, `/pos`, `/rekap`, `/transaksi` sukses 100% |
| **6** | `npm run docs` | `scripts/dev-hybrid.mjs --docs` | Mencetak status environment, DB, rute RBAC, skrip npm, & checklist produksi |
| **7** | `npm run test:e2e` | Playwright (`Desktop Chrome`, `tests/e2e/`) | **31 passed, 0 failed** (`offline-pos.spec.js` conditional skip saat `NEXT_PUBLIC_ENABLE_OFFLINE_SYNC !== "true"`) |
| **8** | Audit `console.log` | Scan `src/**/*.{js,jsx}` | **0 kemunculan `console.log(` mentah** (hanya structured `logger.js`) |

---

## 2. Matriks Unit Test (`tests/unit/` — Total 59 Tests)

### 1. `tests/unit/validation.test.js` (8 Tests)
Menguji `normalizeEmail` dan `validateLoginInput` pada `src/lib/validation/auth.js`:
- Trim spasi & konversi lowercase untuk email; return string kosong untuk input non-string.
- Penolakan jika email/password kosong.
- **Aturan keamanan password:** Email dinormalisasi, namun password **TIDAK pernah di-trim**.
- Penolakan format email invalid, email `> 255` karakter, dan password `> 128` karakter.
- Dukungan penuh untuk input bertipe `FormData` maupun plain object.

### 2. `tests/unit/transaction-validation.test.js` (8 Tests)
Menguji integritas payload transaksi POS sesuai skema kanonikal:
- Validasi UUID v4 RFC 4122 sebagai kunci idempotensi.
- Akurasi perhitungan total keranjang multi-item.
- Batas kuantitas (`1` s.d. `500` porsi) dan harga satuan (`> 0` s.d. `10.000.000`).
- Metode bayar yang diizinkan (`tunai` & `qris`), kecukupan uang tunai + kalkulasi kembalian (`change`).
- Validasi path bukti QRIS wajib terikat UID operator (`^<uid>/<filename>.(jpg|jpeg|png|webp)$`, menolak path traversal `../` dan ekstensi terlarang `.pdf`).
- Kelengkapan payload wajib transaksi.

### 3. `tests/unit/pos-cart-and-variants.test.js` (9 Tests)
Menguji pemetaan kategori dan logika varian/catatan POS:
- Tepat **6 kategori resmi POS** (`minuman_es`, `kopi`, `minuman_panas`, `nasi`, `mie`, `snack`).
- Tepat **60 UUID menu** pada `MENU_ID_TO_CATEGORY` (22 Es termasuk 1 legacy, 12 Kopi termasuk 3 legacy, 8 Panas, 7 Nasi, 7 Mie, 4 Snack).
- Disambiguasi akurat menu bernama identik (`Dancow` Es vs Panas, `Indomilk` Es vs Panas) melalui UUID.
- Heuristik fallback berbasis nama menu saat `menu.category` belum diset.
- Pembentukan `cartItemId` unik per kombinasi `menuId_variantId_encodedNotes`.
- Validasi batas catatan maks **150 karakter** tanpa pemotongan diam-diam dan kalkulasi total campuran harga varian & dasar.

### 4. `tests/unit/admin-menu.test.js` (14 Tests)
Menguji manajemen menu Owner dan proteksi RBAC:
- Pemetaan kategori 6 slug resmi & fallback nilai kosong pada `getMenuCategory`.
- Validasi form menu (nama wajib/non-whitespace, harga valid, validasi stok).
- Validasi manajemen varian (`create`, penolakan nama kosong/harga negatif, kewajiban `variantId` pada `update`/`toggle_active`/`delete`).
- Penegakan otorisasi RBAC: mengizinkan `owner`, menolak `kasir` dan pengguna tidak terautentikasi.

### 5. `tests/unit/offline-sync.test.js` (20 Tests)
Menguji seluruh 20 skenario engine **Offline-First & Sync Queue** (`src/lib/offline/`):
1. Struktur menu + `menu_variants` untuk caching IndexedDB.
2. Pengambilan dan filter varian aktif secara offline dari cache.
3. Pembuatan transaksi offline dengan UUID dan kode unik.
4. Dukungan pembayaran Tunai (`tunai`) saat offline beserta kembalian.
5. Penonaktifan/penolakan mutlak metode `qris` saat offline.
6. Pengurangan estimasi stok lokal seketika saat checkout offline.
7. Status antrean standar (`pending`, `processing`, `synced`, `conflict`, `failed`).
8. Pengurutan eksekusi sinkronisasi secara **FIFO** (`created_at ASC`).
9. Isolasi operator: antrean milik operator lain dilewati dan tetap `pending`.
10. Penandaan `conflict` untuk antrean tanpa identitas operator valid tanpa menghapus payload.
11. Web Locks API (`navigator.locks.request`) dan deteksi lock oleh tab lain.
12. Fallback Storage Lock (`localStorage`) dengan lease heartbeat saat Web Locks tidak tersedia.
13. Crash recovery memulihkan status `processing`/`syncing` kembali ke `pending`.
14. Perhitungan *exponential backoff* maksimal 30 detik.
15. Transisi ke status `failed` setelah mencapai `MAX_SYNC_RETRIES` (5x).
16. Penandaan `conflict` atas penolakan stok server (`WN035`) tanpa penghapusan data.
17. Penandaan `conflict` atas menu nonaktif di server (`WN033`).
18. Pemisahan konektivitas LAN/Wi-Fi dari keterjangkauan server Supabase (`checkSupabaseHealth`).
19. Tampilan badge `* BELUM TERSINKRONISASI *` pada struk offline.
20. Tampilan badge `* TERSINKRONISASI *` pada struk tersinkronisasi.

---

## 3. Matriks Pengujian E2E Playwright (`tests/e2e/` — 11 Spec Files, 32 Skenario)

| File Spec | Skenario | Fokus Skenario yang Diuji |
| :--- | :---: | :--- |
| `login.spec.js` | 4 | Render form login & branding, validasi HTML5 field kosong, pesan error kredensial salah, audit tidak bocornya `SUPABASE_SERVICE_ROLE_KEY`. |
| `auth-guard.spec.js` | 2 | Redirect pengunjung anonim dari `/` dan `/pos` ke `/login`. |
| `rbac-and-pos.spec.js` | 3 | Login `kasir@test.com` masuk `/pos`, label `Kasir 1`, sidebar kasir hanya punya `/pos` & `/rekap`, blokir `/`, `/menu`, `/transaksi`; login `owner@test.com` masuk `/`, verifikasi urutan tepat 4 menu sidebar Owner (`["/", "/menu", "/rekap", "/transaksi"]`); navigasi client tanpa full page reload. |
| `admin-menu.spec.js` | 2 | Kasir ditolak dari `/menu` -> `/pos`; Owner akses `/menu` (60 menu), filter kategori & cari, klik **Edit Menu** memverifikasi seluruh field terisi lalu simpan + restore data awal, buka **Modal Panduan Sistem** (`? Panduan`) dari header, serta buka modal Tambah Menu & Kelola Varian. |
| `offline-pos.spec.js` | 1 | Diberi `test.skip(process.env.NEXT_PUBLIC_ENABLE_OFFLINE_SYNC !== "true")`. Bila flag diaktifkan: simulasi offline, checkout Tunai offline, badge struk `BELUM TERSINKRONISASI`, QRIS nonaktif, & persistensi antrean IndexedDB. |
| `owner-checkout-and-kasir.spec.js` | 1 | Alur checkout POS oleh Owner, pencatatan identitas operator (`profile_id`), dan verifikasi riwayat muncul di `/transaksi`. |
| `hydration-audit.spec.js` | 2 | Konsistensi SSR/CSR `MixedSalesChart` pada hard refresh dan audit **0 hydration mismatch** di seluruh 7 rute. |
| `sidebar-viewport-qa.spec.js` | 7 | Audit posisi tetap sidebar, urutan tepat 4 link Owner (`["/", "/menu", "/rekap", "/transaksi"]`), drawer mobile, dan bottom nav di 7 viewport (Full HD 1080p s.d. Mobile 390x844). |
| `payment-details-compact.spec.js` | 5 | Verifikasi keterbacaan & tata letak kartu ringkasan pembayaran di 5 viewport. |
| `visual-audit.spec.js` | 1 | Pemeriksaan visual komponen inti Halaman POS & tema **Classic Brown Web (`#DEB887` & `#FFFFFF`)**. |
| `final-qa.spec.js` | 4 | Responsivitas & kontras tema di `/login` dan Dashboard Owner, zero horizontal overflow di seluruh rute mobile/tablet, serta kepatuhan aksesibilitas `prefers-reduced-motion`. |
