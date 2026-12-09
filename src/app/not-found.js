/**
 * File ini dibuat untuk: Menampilkan halaman fallback 404 ketika pengguna mengakses rute URL yang tidak terdaftar.
 * Hubungan modul: Dirender otomatis oleh Next.js App Router dan menautkan kembali ke rute beranda ("/").
 */

import Link from "next/link";

/**
 * Komponen halaman 404 (Not Found) bergaya Coklat Klasik untuk mengarahkan pengguna kembali ke beranda.
 * @returns {JSX.Element} Kartu informasi rute tidak ditemukan beserta tautan kembali.
 */
export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] text-[#2C1D11] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white/90 backdrop-blur-md border border-[#DEB887] shadow-xl p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-[#FAF6F0] border border-[#DEB887] text-xs font-mono font-bold text-[#8B5E34]">
          404 · Rute Tidak Tersedia
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-[#2C1D11]">Halaman Tidak Ditemukan</h1>
          <p className="text-xs text-[#6B4F35] leading-relaxed">
            Alamat halaman yang Anda buka tidak tersedia atau telah dipindahkan.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] text-white text-xs font-bold transition shadow-xs"
          >
            Kembali ke Halaman Utama
          </Link>
        </div>
      </div>
    </div>
  );
}
