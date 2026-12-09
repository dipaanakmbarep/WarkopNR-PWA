/**
 * File ini dibuat untuk: Menampilkan 4 kartu KPI utama Dashboard (Total Penjualan, Jumlah Transaksi, Tunai, dan QRIS).
 * Hubungan modul: Dirender oleh src/app/(authenticated)/page.js menggunakan formatRupiah dan animasi masuk berurutan.
 */

import { formatRupiah } from "@/lib/format";

/**
 * Komponen grid 4 kartu ringkasan KPI finansial dengan angka tabular-nums sejajar.
 * @param {{ data: object, isOwner: boolean }} props Data ringkasan transaksi dan penanda peran Owner.
 * @returns {JSX.Element} Baris 4 kartu KPI Dashboard.
 */
export default function SummaryCards({ data, isOwner }) {
  const { totalCount, totalRevenue, cashCount, cashRevenue, qrisCount, qrisRevenue } = data;
  const scopeLabel = isOwner ? "Seluruh Kasir" : "Kasir Anda";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Total Penjualan */}
      <div
        className="bg-white/85 backdrop-blur-md rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border border-[#DEB887]/50 border-t-2 border-t-[#8B5E34] shadow-md hover:border-[#DEB887] transition-all flex flex-col justify-between interactive-card animate-card-swipe text-[#2C1D11]"
        style={{ "--stagger-index": 0 }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B4F35]">
              Total Penjualan
            </span>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FAF6F0] to-[#DEB887]/35 border border-[#DEB887]/70 text-[#8B5E34] flex items-center justify-center shadow-2xs shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <p
            style={{ "--stagger-index": 0 }}
            className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight leading-tight animate-kpi-number"
          >
            {formatRupiah(totalRevenue)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#9A7D60]">
          <span>Lingkup data:</span>
          <span className="font-semibold text-[#8B5E34] font-mono tabular-nums">{scopeLabel}</span>
        </div>
      </div>

      {/* 2. Jumlah Transaksi */}
      <div
        className="bg-white/85 backdrop-blur-md rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border border-[#DEB887]/50 border-t-2 border-t-[#DEB887] shadow-md hover:border-[#DEB887] transition-all flex flex-col justify-between interactive-card animate-card-swipe text-[#2C1D11]"
        style={{ "--stagger-index": 1 }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B4F35]">
              Jumlah Transaksi
            </span>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FAF6F0] to-[#DEB887]/35 border border-[#DEB887]/70 text-[#8B5E34] flex items-center justify-center shadow-2xs shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
          <p
            style={{ "--stagger-index": 1 }}
            className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight leading-tight animate-kpi-number"
          >
            {totalCount} <span className="text-xs font-semibold text-[#6B4F35]">struk</span>
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#9A7D60]">
          <span>Database:</span>
          <span className="font-semibold text-[#8B5E34] font-mono tabular-nums">Tervalidasi</span>
        </div>
      </div>

      {/* 3. Pembayaran Tunai */}
      <div
        className="bg-white/85 backdrop-blur-md rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border border-[#DEB887]/50 border-t-2 border-t-[#8B5E34] shadow-md hover:border-[#DEB887] transition-all flex flex-col justify-between interactive-card animate-card-swipe text-[#2C1D11]"
        style={{ "--stagger-index": 2 }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B4F35]">
              Pembayaran Tunai
            </span>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FAF6F0] to-[#DEB887]/35 border border-[#DEB887]/70 text-[#8B5E34] flex items-center justify-center shadow-2xs shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
          <p
            style={{ "--stagger-index": 2 }}
            className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight leading-tight animate-kpi-number"
          >
            {formatRupiah(cashRevenue)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#9A7D60]">
          <span>Volume:</span>
          <span className="font-semibold text-[#8B5E34] font-mono tabular-nums">{cashCount} transaksi</span>
        </div>
      </div>

      {/* 4. Pembayaran QRIS */}
      <div
        className="bg-white/85 backdrop-blur-md rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border border-[#DEB887]/50 border-t-2 border-t-sky-600 shadow-md hover:border-sky-400 transition-all flex flex-col justify-between interactive-card animate-card-swipe text-[#2C1D11]"
        style={{ "--stagger-index": 3 }}
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B4F35]">
              Pembayaran QRIS
            </span>
            <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-300 text-sky-700 flex items-center justify-center shadow-2xs shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
            </div>
          </div>
          <p
            style={{ "--stagger-index": 3 }}
            className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight leading-tight animate-kpi-number"
          >
            {formatRupiah(qrisRevenue)}
          </p>
        </div>
        <div className="mt-2.5 pt-2 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#9A7D60]">
          <span>Volume:</span>
          <span className="font-semibold text-sky-700 font-mono tabular-nums">{qrisCount} transaksi</span>
        </div>
      </div>
    </div>
  );
}
