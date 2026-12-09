/**
 * File ini dibuat untuk: Menampilkan kartu empty-state ketika belum ada transaksi yang tercatat di Dashboard.
 * Hubungan modul: Dirender oleh src/app/(authenticated)/page.js saat totalCount transaksi bernilai 0.
 */

/**
 * Komponen tampilan kosong Dashboard dengan pesan kontekstual untuk Owner maupun Kasir.
 * @param {{ isOwner: boolean }} props Penanda apakah pengguna yang melihat adalah Owner.
 * @returns {JSX.Element} Kartu informasi kosong bergaya Coklat Klasik.
 */
export default function DashboardEmptyState({ isOwner }) {
  return (
    <div
      className="bg-white/85 backdrop-blur-md rounded-2xl p-8 sm:p-12 text-center border border-[#DEB887]/50 shadow-md flex flex-col items-center justify-center text-[#2C1D11] animate-card-swipe"
      style={{ "--stagger-index": 4 }}
    >
      <div className="w-16 h-16 rounded-2xl bg-[#DEB887]/30 border border-[#DEB887]/60 flex items-center justify-center text-[#8B5E34] mb-4 shadow-sm">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>

      <h3 className="text-base sm:text-lg font-extrabold text-[#2C1D11] mb-1.5">
        Belum Ada Transaksi Tercatat
      </h3>

      <p className="text-xs sm:text-sm text-[#6B4F35] max-w-md mx-auto mb-6 leading-relaxed">
        {isOwner
          ? "Database transaksi saat ini kosong. Seluruh transaksi kasir yang masuk nantinya akan otomatis teragregasi di sini."
          : "Anda belum memproses transaksi penjualan pada sistem. Transaksi kasir Anda akan muncul di sini setelah diproses."}
      </p>

      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF6F0] border border-[#DEB887]/50 text-xs text-[#6B4F35] font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34] animate-pulse" />
        <span>Fitur pembuatan transaksi kasir tersedia pada <strong className="text-[#2C1D11]">Halaman POS</strong></span>
      </div>
    </div>
  );
}
