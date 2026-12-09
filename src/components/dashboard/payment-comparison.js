/**
 * File ini dibuat untuk: Membandingkan porsi omzet, volume struk, dan rata-rata nilai transaksi antara Tunai dan QRIS.
 * Hubungan modul: Dirender oleh halaman Dashboard (src/app/(authenticated)/page.js) dengan data agregat dari getDashboardData.
 */

import { formatRupiah } from "@/lib/format";

/**
 * Komponen perbandingan metode pembayaran lengkap dengan progress bar proporsi persentase Tunai vs QRIS.
 * @param {{ data: object }} props Statistik totalCount, totalRevenue, cashCount, cashRevenue, qrisCount, qrisRevenue.
 * @returns {JSX.Element} Kartu perbandingan pembayaran dua kolom.
 */
export default function PaymentComparison({ data }) {
  const { totalCount, totalRevenue, cashCount, cashRevenue, qrisCount, qrisRevenue } = data;

  const cashRevenuePct = totalRevenue > 0 ? Math.round((cashRevenue / totalRevenue) * 100) : 0;
  const qrisRevenuePct = totalRevenue > 0 ? 100 - cashRevenuePct : 0;

  const cashCountPct = totalCount > 0 ? Math.round((cashCount / totalCount) * 100) : 0;
  const qrisCountPct = totalCount > 0 ? 100 - cashCountPct : 0;

  const avgCash = cashCount > 0 ? Math.round(cashRevenue / cashCount) : 0;
  const avgQris = qrisCount > 0 ? Math.round(qrisRevenue / qrisCount) : 0;

  return (
    <div
      className="bg-white/85 backdrop-blur-md rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border border-[#DEB887]/50 shadow-md text-[#2C1D11] animate-card-swipe"
      style={{ "--stagger-index": 5 }}
    >
      {/* Header Compact dengan Proporsi Bar Terpadu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 mb-2 border-b border-[#DEB887]/30">
        <div className="flex items-center gap-2">
          <h3 className="text-xs sm:text-sm font-bold text-[#2C1D11] tracking-tight">
            Perbandingan Metode Pembayaran
          </h3>
          <span className="text-[10px] text-[#6B4F35] hidden sm:inline">
            • Tunai vs QRIS
          </span>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* Mini Inline Proportion Bar & Legend */}
          <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums font-semibold">
            <span className="text-[#8B5E34] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34]" />
              {cashRevenuePct}%
            </span>
            <div className="w-20 sm:w-28 h-2 rounded-full bg-[#FAF6F0] border border-[#DEB887]/40 overflow-hidden flex shadow-inner">
              <div
                style={{ width: `${cashRevenuePct}%`, "--stagger-index": 5 }}
                className="bg-[#8B5E34] h-full transition-all duration-300 animate-progress-fill"
                title={`Tunai: ${cashRevenuePct}%`}
              />
              <div
                style={{ width: `${qrisRevenuePct}%`, "--stagger-index": 5 }}
                className="bg-sky-500 h-full transition-all duration-300 animate-progress-fill"
                title={`QRIS: ${qrisRevenuePct}%`}
              />
            </div>
            <span className="text-sky-700 flex items-center gap-1">
              {qrisRevenuePct}%
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            </span>
          </div>

          <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-[#FAF6F0] border border-[#DEB887]/50 text-[#6B4F35] font-semibold shrink-0">
            Total {formatRupiah(totalRevenue)}
          </span>
        </div>
      </div>

      {/* Detail 2 Columns Comparison - Ultra Compact */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {/* Kolom 1: Tunai */}
        <div className="p-2 sm:p-2.5 rounded-lg bg-[#FAF6F0] border border-[#DEB887]/40 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-[#DEB887]/30 text-[#3B2616] border border-[#DEB887]/60">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34]" />
              Tunai (Cash)
            </span>
            <span className="text-[11px] font-mono tabular-nums font-bold text-[#8B5E34]">
              {cashRevenuePct}% Omzet
            </span>
          </div>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight my-0.5">
            {formatRupiah(cashRevenue)}
          </p>
          <div className="pt-1 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#6B4F35] tabular-nums">
            <span>Volume: <strong className="text-[#2C1D11] font-bold">{cashCount} struk</strong> ({cashCountPct}%)</span>
            <span>Rata-rata: <strong className="text-[#2C1D11] font-bold font-mono tabular-nums">{formatRupiah(avgCash)}</strong></span>
          </div>
        </div>

        {/* Kolom 2: QRIS */}
        <div className="p-2 sm:p-2.5 rounded-lg bg-[#FAF6F0] border border-[#DEB887]/40 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-300">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
              QRIS Digital
            </span>
            <span className="text-[11px] font-mono tabular-nums font-bold text-sky-700">
              {qrisRevenuePct}% Omzet
            </span>
          </div>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight my-0.5">
            {formatRupiah(qrisRevenue)}
          </p>
          <div className="pt-1 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#6B4F35] tabular-nums">
            <span>Volume: <strong className="text-[#2C1D11] font-bold">{qrisCount} struk</strong> ({qrisCountPct}%)</span>
            <span>Rata-rata: <strong className="text-[#2C1D11] font-bold font-mono tabular-nums">{formatRupiah(avgQris)}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}

