# Warkop NR POS PWA

> Sistem Kasir Digital (*Point of Sale*) & Manajemen Operasional berbasis web untuk **Warung Kopi Nikmat Rasa (Warkop NR)** dengan tema **Coklat Klasik (`#DEB887` & `#FFFFFF`)**.

![Next.js](https://img.shields.io/badge/Next.js-16.4.6-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19.3.0-blue?style=flat-square&logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-38B2AC?style=flat-square&logo=tailwind-css)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_17-3ECF8E?style=flat-square&logo=supabase)
![Testing](https://img.shields.io/badge/Testing-Vitest_%7C_Playwright-brightgreen?style=flat-square)

---

## 1. Ringkasan Sistem

**Warkop NR POS PWA** dibangun menggunakan **Next.js 16 (App Router + Turbopack)**, **React 19**, **Tailwind CSS 4**, **Supabase PostgreSQL 17**, dan **JavaScript ES2024/JSX murni** (tanpa TypeScript). Seluruh transaksi penjualan, pemotongan stok, autentikasi pengguna, hingga penyimpanan bukti transfer QRIS berjalan terpusat dan terintegrasi langsung melalui database serta RPC atomik PostgreSQL.

---

## 2. Peran Pengguna & Hak Akses (RBAC)

| Peran | Rute Akses | Hak & Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **Owner** | `/`, `/menu`, `/rekap`, `/transaksi` *(+ `/pos` jika diperlukan)* | Memantau Dashboard KPI & grafik penjualan, mengelola penuh 7 atribut menu, varian, dan stok cepat `+/-`, mengaudit seluruh riwayat transaksi + foto bukti QRIS, serta mengunduh Rekap PDF & Excel global. |
| **Kasir** | `/pos`, `/rekap` | Melayani pesanan pelanggan di Terminal POS (6 kategori, varian, catatan, Tunai otomatis hitung kembalian, QRIS wajib unggah bukti transfer, cetak struk 58mm/80mm) dan meninjau rekap penjualan pribadinya. |

---

## 3. Fitur Utama

- **Global Entry Splash Screen:** Gerbang animasi SVG & CSS kedai kopi klasik pada pembukaan tab baru (baik belum maupun sudah login), dengan tombol *Lewati* dan proteksi *reduced-motion*.
- **Autentikasi & Keamanan Berlapis:** Login berbasis Supabase Auth (`proxy.js` pembersih cookie `sb-*` basi, fail-fast timeout 2500ms), validasi Server Actions, dan Row-Level Security (RLS) PostgreSQL.
- **Dashboard Owner (`/`):** 4 kartu KPI bertipografi `tabular-nums`, Grafik Penjualan Mixed (SVG Bar + Line), perbandingan Tunai vs QRIS, 5 transaksi terakhir, serta panel informasi sistem yang ringkas (*collapsed* secara default).
- **Kelola Menu Owner (`/menu`):** CRUD 7 field menu (Nama, Kategori, Harga, Stok, Deskripsi, Foto `menu-images`, Status Aktif), penyesuaian stok cepat `+/-` atomik (`admin_adjust_menu_stock`), pengelolaan varian (`admin_manage_menu_variant`), dan dialog konfirmasi sebelum menonaktifkan menu.
- **Terminal POS Kasir (`/pos`):** Katalog 6 kategori resmi (*Minuman Es*, *Kopi*, *Minuman Panas*, *Nasi*, *Mie*, *Snack*), pencarian instan, modal pilihan varian & catatan, sinkronisasi stok real-time, pembayaran Tunai (tombol cepat & kembalian otomatis) dan QRIS (wajib unggah foto ke bucket privat `qris-proofs`), serta cetak struk thermal 58mm/80mm.
- **Rekap Penjualan (`/rekap`):** 4 mode filter periode waktu WIB (*Harian*, *Mingguan*, *Bulanan*, *Rentang Tanggal Kustom*), tombol *Refresh*, grafik tren, peringkat Menu Terlaris, serta ekspor siap pakai **PDF A4** dan **Excel (`.xlsx` 3 worksheet)**.
- **Semua Transaksi (`/transaksi`):** Audit lintas kasir khusus Owner lengkap dengan preset tanggal WIB, nominal Tunai & Kembalian, detail item, dan *lightbox zoom* foto bukti QRIS via Signed URL 5 menit.
- **Pengalaman Pengguna Modern:** Jam & tanggal live WIB di header, badge peran, popup **Panduan Operasional `?`**, `StatusFeedbackModal` animasi SVG sukses/gagal, serta skeleton loading instan antarhalaman.

---

## 4. Tech Stack

| Kategori | Teknologi | Versi |
| :--- | :--- | :--- |
| **Framework & Routing** | Next.js (App Router + Turbopack) | `16.4.6` |
| **UI Library** | React & React DOM | `19.3.0` |
| **Styling & Motion** | Tailwind CSS & Pure CSS/SVG GPU | `4.3.3` |
| **Database, Auth & Storage** | Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL 17) | `0.12.7` / `2.119.0` |
| **Ekspor Laporan** | `jspdf`, `jspdf-autotable`, `xlsx` (SheetJS) | `4.2.1` / `5.0.9` / `0.18.5` |
| **Testing** | Vitest (`jsdom`) & Playwright | `5.1.0` / `1.65.1` |
| **Quality Gates** | ESLint, Knip, Dependency Cruiser | `9` / `6.45.1` / `18.7.2` |

---

## 5. Cara Menjalankan Lokal & Tunnel

### Menjalankan Secara Lokal
1. **Instalasi dependensi:**
   ```bash
   npm install
   ```
2. **Nyalakan Docker Desktop & Supabase Lokal:**
   ```bash
   npx supabase start
   ```
3. **Konfigurasi Environment:**
   Salin `.env.example` menjadi `.env.local` lalu lengkapi URL, Anon Key, dan Service Role Key dari hasil `npx supabase start`.
4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   *(Gunakan `npm run docs` untuk melihat ringkasan status environment, rute RBAC, dan perintah CLI di terminal).*

### Menjalankan Tunnel Database untuk Pengujian Netlify (`localtunnel`)
Jika ingin menghubungkan deployment preview Netlify ke Supabase Docker lokal sementara:
```bash
npm run tunnel:db
```
*(Terminal tunnel dan Docker harus tetap aktif selama pengujian. Domain `*.loca.lt` dan header `bypass-tunnel-reminder` sudah didukung otomatis di `next.config.mjs` & klien Supabase).*

---

## 6. Perintah Verifikasi & Pengujian

```bash
npm run lint        # Audit ESLint (wajib 0 error, 0 warning)
npm run knip        # Audit dead code & unused dependencies (wajib 0 unused)
npm run depcruise   # Audit dependensi arsitektur src/ (wajib 0 violations)
npm run test        # Unit & integration tests dengan Vitest
npm run build       # Simulasi kompilasi produksi Next.js 16 Turbopack
npm run test:e2e    # End-to-End tests dengan Playwright
```

---

## 7. Struktur Folder Utama & Peta Dokumen Arsip

```text
WarkopNR-Pwa-Complete/
├── APS/                # Arsip cetak biru spesifikasi awal, SQL lengkap, & desain UX
├── docs/               # Paket dokumentasi proyek, laporan akademik, & tools generator
│   ├── Wodocs.md       # Dokumentasi sistem versi Online-Ready (publik)
│   ├── docLengkap.md   # Dokumentasi teknis master menyeluruh (unredacted)
│   ├── laporan/        # Laporan akademik resmi berformat Microsoft Word (.docx)
│   └── tools/          # Skrip Python generator dokumen Word (generate_laporan_word.py)
├── public/             # LogoNR.jpg, manifest PWA, halaman fallback, & aset statis
├── scripts/            # CLI launcher (dev-hybrid.mjs) & tunnel lokal (tunnel-supabase.mjs)
├── src/                # Seluruh kode sumber aplikasi Next.js App Router (73 file)
├── supabase/           # Konfigurasi lokal, migrasi kanonikal SQL, & seed 60 menu / 54 varian
└── tests/              # Suite unit test Vitest (5 file) & E2E Playwright (12 spec)
```

- **Panduan Sistem (Online-Ready):** [docs/Wodocs.md](docs/Wodocs.md)
- **Referensi Teknis Lengkap:** [docs/docLengkap.md](docs/docLengkap.md)
- **Arsip Blueprint & SQL:** [APS/](APS/)
- **Laporan Akademik Word:** [docs/laporan/](docs/laporan/)
