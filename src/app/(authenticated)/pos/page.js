/**
 * File ini dibuat untuk: Menyediakan halaman Terminal Kasir /pos tempat Kasir dan Owner memilih menu, mengelola keranjang, dan memproses pembayaran.
 * Hubungan modul: Mengambil menu aktif melalui getActiveMenus (src/services/menu.js) lalu merender komponen interaktif POSLayout.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUserWithProfile } from "@/app/actions/auth";
import { getActiveMenus } from "@/services/menu";
import { redirect } from "next/navigation";
import POSLayout from "@/components/pos/pos-layout";

export const metadata = {
  title: "Kasir POS — Warkop NR",
  description: "Antarmuka Point of Sale dan Keranjang Belanja Warkop NR",
};

/**
 * Komponen async internal yang mengambil daftar menu aktif dan informasi operator aktif untuk sesi POS.
 * @returns {Promise<JSX.Element>} Banner header POS dan tata letak interaktif POSLayout.
 */
async function POSContent() {
  await connection();

  // Jalankan pengecekan sesi & pengambilan katalog menu aktif secara paralel untuk memangkas latency awal
  const [{ user, profile }, { data: menus, error: menuError }] = await Promise.all([
    getCurrentUserWithProfile(),
    getActiveMenus(),
  ]);

  if (!user || !profile) {
    redirect("/login");
  }

  return (
    <div className="space-y-6 animate-in text-[#2C1D11]">
      {/* Header Info Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DEB887]/30">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase mb-1.5 bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/60">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34] animate-pulse" />
            Terminal Kasir • Point of Sale
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2C1D11] tracking-tight">
            Halaman POS
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4F35] mt-0.5">
            Pilih menu pesanan pelanggan untuk dimasukkan ke keranjang kasir.
          </p>
        </div>

        {/* Status Badge - Mempertahankan label "Operator:" untuk kompatibilitas pengujian E2E */}
        <div className="self-start sm:self-center px-3 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 text-xs font-mono text-[#2C1D11] shadow-xs">
          Operator: <span className="font-bold text-[#8B5E34]">{profile.display_name || user.email}</span>
        </div>
      </div>

      {/* Error state jika query gagal */}
      {menuError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 shadow-md">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="font-bold text-sm text-rose-900">Gagal Mengambil Katalog Menu</p>
            <p className="mt-1 leading-relaxed text-rose-700 font-mono text-[11px]">{menuError}</p>
          </div>
        </div>
      )}

      {/* Main Interactive POS Grid */}
      <POSLayout initialMenus={menus || []} user={user} profile={profile} />
    </div>
  );
}

/**
 * Kerangka loading sementara halaman POS (katalog menu kiri dan panel keranjang kanan).
 * @returns {JSX.Element} Tampilan skeleton grid POS responsif.
 */
function POSSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-20 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-[65%] grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
          ))}
        </div>
        <div className="hidden lg:block lg:w-[35%] h-96 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      </div>
    </div>
  );
}

/**
 * Halaman rute /pos yang membungkus POSContent di dalam Suspense.
 * @returns {JSX.Element} Halaman Terminal Kasir POS.
 */
export default function POSPage() {
  return (
    <Suspense fallback={<POSSkeleton />}>
      <POSContent />
    </Suspense>
  );
}
