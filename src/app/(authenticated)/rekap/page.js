/**
 * File ini dibuat untuk: Menyediakan halaman /rekap untuk laporan penjualan harian, mingguan, bulanan, dan rentang tanggal kustom.
 * Hubungan modul: Memanggil getRekapData (src/app/actions/rekap.js) dengan isolasi RLS Owner/Kasir lalu meneruskannya ke RekapView.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUserWithProfile } from "@/app/actions/auth";
import { getRekapData } from "@/app/actions/rekap";
import { redirect } from "next/navigation";
import RekapView from "@/components/rekap/rekap-view";

export const metadata = {
  title: "Rekap Penjualan — Warkop NR POS",
  description: "Laporan rekapitulasi penjualan harian kasir Warkop NR",
};

/**
 * Komponen async internal untuk memuat data rekap awal sesuai hak akses pengguna (global Owner / pribadi Kasir).
 * @returns {Promise<JSX.Element>} Tampilan RekapView atau pesan error jika gagal memuat.
 */
async function RekapContent() {
  await connection();

  // Jalankan validasi sesi & pengambilan data rekap awal secara paralel (React cache mencegah query auth ganda)
  const [{ user, profile }, { data: rekapData, error: rekapError }] = await Promise.all([
    getCurrentUserWithProfile(),
    getRekapData(),
  ]);

  if (!user || !profile) {
    redirect("/login");
  }

  // Guard RBAC: Izinkan Owner dan Kasir
  if (!["owner", "kasir"].includes(profile.role)) {
    redirect("/pos");
  }

  const isOwner = profile.role === "owner";

  return (
    <div className="space-y-6">
      {rekapError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 shadow-md">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="font-bold text-sm text-rose-900">Gagal Memuat Rekap</p>
            <p className="mt-1 leading-relaxed text-rose-700 font-mono text-xs">{rekapError}</p>
          </div>
        </div>
      )}

      <RekapView
        initialData={rekapData}
        isOwner={isOwner}
        userName={profile.display_name || user.email}
      />
    </div>
  );
}

/**
 * Kerangka loading sementara saat agregasi rekap penjualan sedang dihitung di server.
 * @returns {JSX.Element} Tampilan skeleton kartu KPI dan area grafik/tabel rekap.
 */
function RekapSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-20 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
        ))}
      </div>
      <div className="h-72 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
    </div>
  );
}

/**
 * Halaman rute /rekap yang membungkus RekapContent dengan Suspense fallback.
 * @returns {JSX.Element} Halaman Rekap Penjualan.
 */
export default function RekapPage() {
  return (
    <Suspense fallback={<RekapSkeleton />}>
      <RekapContent />
    </Suspense>
  );
}
