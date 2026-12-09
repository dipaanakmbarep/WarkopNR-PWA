/**
 * File ini dibuat untuk: Menampilkan bagian header sapaan operasional pada Dashboard Owner beserta tanggal WIB hari ini.
 * Hubungan modul: Dirender oleh src/app/(authenticated)/page.js dan memakai formatJakartaDate (src/lib/format.js).
 */

import { formatJakartaDate } from "@/lib/format";

/**
 * Komponen header Dashboard yang menampilkan nama operator aktif dan tanggal operasional Asia/Jakarta.
 * @param {{ profile: object, email: string }} props Profil pengguna dan email aktif.
 * @returns {JSX.Element} Header banner Dashboard.
 */
export default function DashboardHeader({ profile, email }) {
  const isOwner = profile?.role === "owner";
  const displayName = profile?.display_name || email?.split("@")[0] || "Owner";
  const todayFormatted = formatJakartaDate(new Date());

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DEB887]/50">
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase mb-1.5 bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/60">
          <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34] animate-pulse" />
          {isOwner ? "Panel Owner" : "Halaman POS"}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2C1D11] tracking-tight">
          Ringkasan Operasional
        </h1>
        <p className="text-xs sm:text-sm text-[#6B4F35] mt-0.5">
          Selamat datang, <span className="font-semibold text-[#2C1D11]">{displayName}</span>. Pantau performa kasir dan penjualan Warkop NR.
        </p>
      </div>

      <div className="flex sm:flex-col items-start sm:items-end justify-between shrink-0 bg-[#FAF6F0] sm:bg-transparent p-3 sm:p-0 rounded-xl border sm:border-0 border-[#DEB887]/40">
        <span className="text-[11px] text-[#9A7D60] uppercase tracking-wider font-semibold">
          Tanggal Operasional
        </span>
        <span className="text-xs sm:text-sm font-bold text-[#2C1D11] font-mono">
          {todayFormatted}
        </span>
        <span className="text-[10px] text-[#9A7D60] font-mono hidden sm:inline">
          WIB (Asia/Jakarta)
        </span>
      </div>
    </div>
  );
}

