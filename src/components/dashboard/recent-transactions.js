/**
 * File ini dibuat untuk: Menampilkan daftar 5 transaksi terbaru di Dashboard beserta tautan cepat ke halaman /transaksi.
 * Hubungan modul: Dirender oleh src/app/(authenticated)/page.js menggunakan utilitas formatRupiah dan formatJakartaDateTime.
 */

import Link from "next/link";
import { formatRupiah, formatJakartaDateTime } from "@/lib/format";

/**
 * Komponen tabel (desktop) dan daftar kartu (mobile) untuk 5 transaksi paling baru di Dashboard Owner.
 * @param {{ transactions: Array<object> }} props Daftar 5 transaksi terbaru hasil query getDashboardData.
 * @returns {JSX.Element|null} Kartu daftar transaksi terbaru atau null jika kosong.
 */
export default function RecentTransactions({ transactions }) {
  if (!transactions || transactions.length === 0) {
    return null;
  }

  return (
    <div
      className="bg-white/85 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-[#DEB887]/50 shadow-md text-[#2C1D11] animate-card-swipe"
      style={{ "--stagger-index": 6 }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#DEB887]/30 mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#2C1D11] tracking-tight">
            Transaksi Terbaru
          </h3>
          <p className="text-[11px] text-[#6B4F35]">
            5 data transaksi terakhir yang tercatat di database PostgreSQL
          </p>
        </div>
        <Link
          href="/transaksi"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold transition-all self-start sm:self-auto cursor-pointer"
        >
          <span>Kelola Semua Transaksi</span>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>

      {/* Desktop Table View */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#DEB887]/40 text-[11px] text-[#6B4F35] uppercase font-semibold">
              <th className="pb-3 font-semibold">ID / Kode</th>
              <th className="pb-3 font-semibold">Waktu</th>
              <th className="pb-3 font-semibold">Kasir</th>
              <th className="pb-3 font-semibold">Metode</th>
              <th className="pb-3 font-semibold text-right">Total Transaksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DEB887]/20">
            {transactions.map((t) => {
              const cashierDisplay = t.profile_id
                ? `Kasir (${t.profile_id.slice(0, 6)}…)`
                : "Operator";

              return (
                <tr key={t.id} className="hover:bg-[#DEB887]/15 transition-colors">
                  <td className="py-3 font-mono tabular-nums font-bold text-[#2C1D11]">
                    {t.transaction_code}
                  </td>
                  <td className="py-3 text-[#6B4F35] font-mono tabular-nums text-[11px]">
                    {formatJakartaDateTime(t.transaction_time)}
                  </td>
                  <td className="py-3 text-[#6B4F35] font-medium">
                    {cashierDisplay}
                  </td>
                  <td className="py-3">
                    {t.payment_method === "qris" ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-300">
                        QRIS
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]">
                        Tunai
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right font-bold text-[#8B5E34] font-mono tabular-nums">
                    {formatRupiah(t.total_amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List View */}
      <div className="sm:hidden space-y-2.5">
        {transactions.map((t) => {
          const cashierDisplay = t.profile_id
            ? `Kasir (${t.profile_id.slice(0, 6)}…)`
            : "Operator";

          return (
            <div
              key={t.id}
              className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#2C1D11] text-xs">
                  {t.transaction_code}
                </span>
                {t.payment_method === "qris" ? (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-300">
                    QRIS
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]">
                    Tunai
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#6B4F35] font-mono">
                <span>{formatJakartaDateTime(t.transaction_time)}</span>
                <span>{cashierDisplay}</span>
              </div>
              <div className="pt-2 border-t border-[#DEB887]/30 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-[#6B4F35] font-semibold">Total</span>
                <span className="font-mono tabular-nums font-bold text-[#8B5E34] text-xs">
                  {formatRupiah(t.total_amount)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
