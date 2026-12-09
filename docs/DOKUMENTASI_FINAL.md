# Dokumentasi Final — Sistem Kasir Digital & Manajemen Operasional Warkop NR

**Versi Dokumen:** Final (2026)  
**Nama Aplikasi:** Warkop NR POS (`warkopnr-pos` v0.1.0)  
**Tema Antarmuka:** Coklat Klasik (`#DEB887` & `#FFFFFF`) — Kontras Tinggi  

---

## 1. Ringkasan Proyek & Tujuan Bisnis

**Warkop NR POS** adalah sistem kasir digital (*Point of Sale*) dan manajemen operasional berbasis web yang dirancang khusus untuk **Warung Kopi Nikmat Rasa (Warkop NR)**. Aplikasi ini berjalan secara terpusat (*real-time*) untuk menggantikan pencatatan manual sehingga seluruh alur penjualan harian, pemantauan stok, verifikasi pembayaran, dan pelaporan keuangan tercatat akurat dalam satu sistem terpadu.

### Tujuan Utama
1. **Mempercepat Transaksi Kasir:** Memudahkan kasir memilih menu, varian, dan catatan pesanan pelanggan serta menghitung kembalian tunai secara otomatis.
2. **Menjaga Akurasi Stok & Harga:** Setiap transaksi memotong stok produk secara atomik dan menyimpan *snapshot* nama serta harga pada saat transaksi terjadi.
3. **Menertibkan Bukti Pembayaran Non-Tunai (QRIS):** Mewajibkan unggah foto bukti transfer QRIS saat pembayaran dan menyimpannya secara aman agar mudah diaudit oleh pemilik usaha.
4. **Menyediakan Laporan Siap Unduh:** Menyajikan ringkasan omzet harian, mingguan, bulanan, maupun rentang tanggal kustom dalam bentuk grafik interaktif serta ekspor resmi ke **PDF (A4)** dan **Excel (`.xlsx`)**.

---

## 2. Peran Pengguna & Hak Akses

Aplikasi menerapkan pemisahan hak akses (*Role-Based Access Control*) secara ketat di sisi server maupun antarmuka antara **Owner (Pemilik)** dan **Kasir**.

| Aspek | Owner (Pemilik Usaha) | Kasir |
|---|---|---|
| **Tujuan Halaman Awal** | `/` (Dashboard Owner) | `/pos` (Halaman POS) |
| **Daftar Menu Navigasi** | 4 Menu: **Dashboard**, **Kelola Menu**, **Rekap**, **Semua Transaksi** | 2 Menu: **Halaman POS**, **Rekap** |
| **Cakupan Data Penjualan** | Seluruh transaksi dari semua operator/kasir | Hanya transaksi yang dicatat oleh akun kasir bersangkutan |
| **Pengelolaan Katalog & Stok** | Penuh (tambah, ubah, atur varian, stok `+/-`, aktif/nonaktif) | Hanya baca menu aktif saat bertransaksi |
| **Audit Bukti QRIS** | Dapat membuka & memperbesar foto bukti transfer QRIS | Mengunggah bukti transfer QRIS saat checkout |

### 2.1 Hak Akses & Fitur Owner (Pemilik)
1. **Dashboard (`/`):**
   - Menampilkan 4 kartu ringkasan kinerja (KPI): **Total Penjualan**, **Jumlah Transaksi**, **Pembayaran Tunai**, dan **Pembayaran QRIS**.
   - **Grafik Penjualan Mixed:** Kombinasi batang nominal transaksi dan garis tren perubahan nilai transaksi dengan tooltip interaktif.
   - **Perbandingan Metode Pembayaran:** Proporsi persentase Tunai vs QRIS, jumlah struk, dan rata-rata nilai transaksi.
   - **Transaksi Terbaru:** Daftar 5 transaksi terakhir beserta metode bayar dan nominal.
   - **Informasi Status Sistem:** Ringkasan kesiapan mesin basis data, keamanan akses, dan mode transaksi atomik.
2. **Kelola Menu (`/menu`):**
   - Ringkasan jumlah **Semua Menu**, **Menu Aktif (POS)**, **Menu Nonaktif**, dan **Stok Habis (0)**.
   - Pencarian teks, filter status aktif/nonaktif, filter ketersediaan stok, dan filter 6 kategori resmi.
   - **Tambah & Edit 7 Data Produk:** `Nama Menu`, `Kategori Menu`, `Harga Dasar (Rp)`, `Stok Tersedia`, `Deskripsi (Opsional)`, `Foto Menu` (JPG/PNG/WebP maks. 2 MB), dan `Status Menu Aktif`.
   - **Kelola Varian Menu:** Menambah, mengubah, mengaktifkan/menonaktifkan, atau menghapus varian harga/ukuran/suhu pada tiap menu.
   - **Penyesuaian Stok Cepat (`+` / `-`):** Mengubah jumlah stok langsung dari kartu menu secara atomik.
   - **Konfirmasi Aman Nonaktif Menu:** Menampilkan dialog konfirmasi sebelum menonaktifkan menu agar tidak tersembunyi dari kasir secara tidak sengaja.
3. **Rekap Penjualan (`/rekap`):**
   - Laporan omzet keseluruhan lintas kasir dengan pilihan periode **Harian**, **Mingguan** (Senin–Minggu), **Bulanan**, dan **Rentang Tanggal** kustom (termasuk tombol cepat *Hari Ini*, *7 Hari*, *Bulan Ini*).
   - Tombol **Refresh** untuk memuat data terkini langsung dari server, lengkap dengan penanda waktu pembaruan terakhir (`WIB`).
   - Menampilkan kartu metrik utama, **Grafik Penjualan Mixed**, proporsi **Tunai vs QRIS**, tabel ringkasan per hari (untuk periode mingguan/bulanan), daftar **Menu Terlaris**, serta daftar transaksi terperinci.
   - **Ekspor Laporan:** Tombol **Export PDF** (format A4 siap cetak), **Export Excel** (`.xlsx`), dan **Cetak** halaman.
4. **Semua Transaksi (`/transaksi`):**
   - Pencarian berdasarkan **Kode Transaksi** (`TRX-...`) atau nama **Operator (Kasir)**.
   - Filter metode pembayaran (**Semua Metode**, **Tunai**, **QRIS**) serta filter **Rentang Tanggal** (`Dari` – `Sampai`) dengan preset *Semua*, *Hari Ini*, *7 Hari*, *Bulan Ini*.
   - Modal detail transaksi menampilkan item pesanan, catatan pelanggan, rincian **Uang Diterima** dan **Kembalian** (untuk pembayaran Tunai), serta **Audit Foto Bukti QRIS** dengan kontrol zoom (`1x`, `1.5x`, `2x`).

### 2.2 Hak Akses & Fitur Kasir
1. **Halaman POS (`/pos`):**
   - Katalog menu aktif lengkap dengan pencarian nama/deskripsi, filter ketersediaan stok (*Semua*, *Tersedia*, *Habis*), dan filter **6 kategori resmi**:
     1. `Minuman Es` (`minuman_es`)
     2. `Kopi` (`kopi`)
     3. `Minuman Panas` (`minuman_panas`)
     4. `Nasi` (`nasi`)
     5. `Mie` (`mie`)
     6. `Snack` (`snack`)
   - **Pemilihan Varian & Catatan:** Menu bervarian membuka modal pilihan varian dan kolom catatan pesanan (maksimal 150 karakter, misalnya tingkat gula atau es batu).
   - **Keranjang Pesanan:** Panel keranjang di sisi kanan (desktop) atau tombol melayang *bottom drawer* (mobile) dengan kontrol tambah/kurang jumlah, edit catatan, hapus item, dan kosongkan keranjang.
   - **Checkout Pembayaran:**
     - **Tunai (Cash):** Dilengkapi tombol cepat *Uang Pas* serta pecahan nominal (`Rp 20.000`, `Rp 50.000`, `Rp 100.000`) dan perhitungan **Kembalian** otomatis.
     - **QRIS:** Menampilkan nominal tagihan QRIS Warkop NR dan **mewajibkan unggah foto bukti transfer** (JPG, PNG, atau WEBP maksimal 3 MB) sebelum tombol konfirmasi aktif.
   - **Struk Digital & Cetak Thermal:** Setelah checkout berhasil, tampil animasi konfirmasi sukses beserta pratinjau struk yang siap dicetak pada printer thermal ukuran **58mm** maupun **80mm**.
2. **Rekap Penjualan (`/rekap`):**
   - Menampilkan ringkasan penjualan khusus milik kasir yang sedang masuk (*Kasir Saya*) dengan filter periode tanggal WIB dan opsi unduh laporan **PDF** / **Excel**.

---

## 3. Alur Kerja Fitur Utama

1. **Autentikasi & Pengarahan Rute:**
   - Pengguna masuk melalui halaman `/login` menggunakan email dan password.
   - Sistem memverifikasi kredensial, memastikan profil pengguna berstatus aktif (`is_active = true`), lalu mengarahkan **Owner** ke `/` dan **Kasir** ke `/pos`.
   - Jika terdapat cookie sesi yang kedaluwarsa/usang, sistem membersihkannya otomatis dengan tenang tanpa mengganggu tampilan halaman login.
2. **Pembuatan Pesanan & Checkout di POS:**
   - Kasir memilih menu dari 6 kategori, menentukan varian serta catatan (jika ada), lalu masuk ke modal **Checkout Pembayaran**.
   - Untuk pembayaran **QRIS**, file gambar bukti transfer diunggah terlebih dahulu ke ruang penyimpanan privat sebelum pencatatan transaksi.
   - Server memvalidasi peran pengguna, ketersediaan stok, harga resmi di basis data, dan kelengkapan pembayaran melalui prosedur transaksi atomik.
3. **Pemotongan Stok & Pencatatan Riwayat:**
   - Dalam satu transaksi atomik di basis data, stok produk berkurang sesuai jumlah pembelian, header transaksi disimpan di `transactions`, dan rincian item beserta *snapshot* harga disimpan di `transaction_items`.
   - Sistem mencegah duplikasi transaksi apabila terjadi pengulangan pengiriman kode sesi (`transaction_id` / `transaction_code`).
4. **Pemantauan & Pelaporan:**
   - Transaksi yang baru selesai langsung muncul pada halaman **Dashboard**, **Semua Transaksi**, dan **Rekap Penjualan** untuk diperiksa maupun diekspor ke PDF/Excel.

---

## 4. Struktur Data & Arsitektur Sistem

Aplikasi dibangun dengan arsitektur web terpusat berbasis **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS 4**, dan **Supabase** sebagai platform autentikasi, basis data PostgreSQL, dan penyimpanan berkas.

### 4.1 Ringkasan 5 Tabel Inti Basis Data (`public`)
| No | Nama Tabel | Fungsi Utama | Kolom & Relasi Kunci |
|---|---|---|---|
| 1 | `profiles` | Menyimpan identitas & peran pengguna | `id` (FK ke `auth.users`), `display_name`, `role` (`owner` / `kasir`), `is_active` |
| 2 | `menus` | Katalog utama produk Warkop NR | `id`, `name`, `category`, `price`, `stock`, `image_path`, `is_active`, `description` |
| 3 | `menu_variants` | Varian ukuran/suhu/rasa per menu | `id`, `menu_id` (FK ke `menus`), `name`, `price`, `is_active` |
| 4 | `transactions` | Header setiap transaksi penjualan | `id`, `profile_id` (FK ke `profiles`), `transaction_code` (unik), `transaction_time`, `total_amount`, `payment_method` (`tunai`/`qris`), `cash_received`, `change`, `qris_image_path` |
| 5 | `transaction_items` | Rincian item & *snapshot* harga transaksi | `id`, `transaction_id` (FK ke `transactions`), `menu_id`, `variant_id`, `menu_name_snapshot`, `variant_name_snapshot`, `unit_price`, `quantity`, `subtotal` (*generated*), `notes` |

### 4.2 Ruang Penyimpanan Gambar (`Storage Buckets`)
| Nama Bucket | Sifat Akses | Kegunaan |
|---|---|---|
| `menu-images` | Publik (*Public*) | Menyimpan foto produk menu yang dikelola Owner pada `/menu` dan ditampilkan di katalog. |
| `qris-proofs` | Privat (*Private*) | Menyimpan foto bukti transfer QRIS dari kasir (`<uid>/<timestamp>_proof.<ext>`). Hanya dapat dibuka oleh pengguna berwenang melalui tautan sementara bertanda tangan (*Signed URL* berdurasi 5 menit). |

### 4.3 Standar Keamanan Sistem
- **Autentikasi & Perlindungan Rute:** Seluruh rute aplikasi (`/`, `/pos`, `/menu`, `/rekap`, `/transaksi`) dilindungi oleh lapisan proxy autentikasi (`src/lib/supabase/proxy.js`) dan verifikasi server-side (`getCurrentUserWithProfile`).
- **Pemisahan Hak Akses (*RLS & Role Guard*):** Kebijakan *Row Level Security* di PostgreSQL dan pengecekan peran di setiap *Server Action* menjamin kasir tidak dapat mengakses halaman maupun mutasi milik Owner, serta hanya dapat melihat transaksi miliknya sendiri.
- **Integritas Data Keuangan:** Total tagihan, kembalian tunai, validasi metode pembayaran, dan pengurangan stok dihitung serta dikunci secara atomik di server (`create_pos_transaction` dan `admin_adjust_menu_stock`) sehingga angka dari klien tidak pernah dipercaya mentah-mentah.
- **Kebersihan Cookie Sesi:** Cookie sesi usang otomatis dibersihkan saat validasi sesi gagal agar aplikasi selalu stabil.

---

## 5. Tampilan & Pengalaman Pengguna (UI/UX)

- **Identitas Visual Coklat Klasik (`#DEB887` & `#FFFFFF`):** Mengusung latar krem hangat (`#FDFBF7`), panel putih bersih, aksen burlywood (`#DEB887`), dan coklat kopi utama (`#8B5E34`) dengan kontras teks tinggi (`#2C1D11`) agar nyaman dibaca pada layar desktop, tablet, ponsel, maupun proyektor.
- **Tipografi Angka Presisi (`tabular-nums`):** Seluruh nominal Rupiah, metrik omzet, kembalian, jam WIB, dan kolom angka pada tabel menggunakan perataan lebar angka seragam.
- **Koreografi Animasi GPU-Accelerated:** Transisi halaman masuk halus, animasi kartu *swipe* kiri-ke-kanan berurutan, pertumbuhan batang grafik dan garis tren, pengisian bar perbandingan pembayaran, serta animasi panel keranjang POS yang tetap menghormati pengaturan aksesibilitas `prefers-reduced-motion`.
- **Popup Status Animasi (`StatusFeedbackModal`):** Umpan balik visual terpusat di tengah layar dengan ikon animasi centang (berhasil) dan silang bergetar ringan (gagal) pada alur login, kegagalan checkout, selebrasi struk POS, penyimpanan menu, serta ekspor laporan PDF/Excel.
- **Header Informatif & Panduan Bawaan:** Header menampilkan jam langsung **WIB**, indikator status **Online**, badge peran (`OWNER` / `KASIR`), serta tombol **Panduan (`?`)** yang menampilkan ringkasan operasional sesuai peran pengguna.

---

## 6. Panduan Menjalankan Aplikasi

### 6.1 Prasyarat
- Node.js versi LTS terbaru dan `npm`.
- Proyek Supabase aktif (URL proyek, Anon/Publishable Key, dan Service Role Key) dengan migrasi skema `supabase/migrations/20261203000000_canonical_warkopnr_schema.sql` telah diterapkan.

### 6.2 Konfigurasi Lingkungan (`.env.local`)
Salin `.env.example` menjadi `.env.local` pada root proyek dan isi variabel berikut:
```env
NEXT_PUBLIC_SUPABASE_URL=<URL_PROYEK_SUPABASE_ANDA>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<ANON_KEY_SUPABASE_ANDA>
SUPABASE_SERVICE_ROLE_KEY=<SERVICE_ROLE_KEY_SERVER_ONLY>
```

### 6.3 Instalasi & Perintah Utama
1. **Instalasi dependensi:**
   ```bash
   npm install
   ```
2. **Menjalankan server pengembangan:**
   ```bash
   npm run dev
   ```
3. **Membangun aplikasi untuk produksi & menjalankannya:**
   ```bash
   npm run build
   npm run start
   ```
4. **Mencetak panduan operasional cepat di terminal:**
   ```bash
   npm run docs
   ```
5. **Pemeriksaan kualitas & pengujian:**
   - `npm run lint` — Pemeriksaan aturan ESLint
   - `npm run knip` — Pemeriksaan file/ekspor/dependensi tidak terpakai
   - `npm run depcruise` — Pemeriksaan aturan dependensi & *circular dependency*
   - `npm run test` — Menjalankan unit test Vitest
   - `npm run test:e2e` — Menjalankan pengujian *end-to-end* Playwright
