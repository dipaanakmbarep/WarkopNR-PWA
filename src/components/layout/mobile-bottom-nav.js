"use client";

/**
 * File ini dibuat untuk: Menyediakan bilah navigasi bawah tetap pada layar mobile untuk berpindah rute cepat dan logout.
 * Hubungan modul: Dirender oleh DashboardShell dan menyesuaikan tautan menu Owner maupun Kasir.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/actions/auth";

/**
 * Komponen navigasi bawah khusus perangkat mobile dengan dukungan safe-area-inset.
 * @param {{ profile: object }} props Data profil aktif untuk menentukan daftar rute.
 * @returns {JSX.Element} Bar navigasi bawah layar sempit.
 */
export default function MobileBottomNav({ profile }) {
  const pathname = usePathname();
  const isOwner = profile?.role === "owner";
  const [isPending, setIsPending] = useState(false);

  // Bersihkan overflow body lalu reset penuh ke /login saat tombol Keluar mobile ditekan
  const handleLogout = async (e) => {
    e.preventDefault();
    if (isPending) return;
    setIsPending(true);
    if (typeof document !== "undefined") {
      document.body.style.overflow = "";
    }
    try {
      await logoutAction();
    } finally {
      // Hapus penanda splash agar sesi baru setelah logout bersih memutar ulang alur Splash -> Login
      try {
        window.sessionStorage.removeItem("warkopnr_login_splash_shown");
      } catch {
        // Abaikan jika sessionStorage diblokir browser
      }
      // Reset penuh Client Router Cache & state halaman login setelah logout
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    }
  };

  const isDashboardActive = pathname === "/";
  const isPosActive = pathname.startsWith("/pos");
  const isRekapActive = pathname.startsWith("/rekap");
  const isMenuActive = pathname.startsWith("/menu");
  const isTransaksiActive = pathname.startsWith("/transaksi");

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-[20px] border-t border-[#DEB887]/50 px-2 py-1.5 shadow-xl pb-[max(0.5rem,env(safe-area-inset-bottom))] text-[#2C1D11]"
      aria-label="Mobile Navigation"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {isOwner ? (
          <>
            {/* 1. Dashboard */}
            <Link
              href="/"
              prefetch={true}
              className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] py-1 transition-transform active:scale-95 ${
                isDashboardActive ? "text-[#8B5E34] font-bold" : "text-[#9A7D60] hover:text-[#2C1D11]"
              }`}
            >
              <div className={`p-1.5 rounded-xl mb-0.5 ${isDashboardActive ? "bg-[#DEB887]/35 text-[#8B5E34] border border-[#DEB887] shadow-2xs" : ""}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <span className="text-[9px] tracking-tight">Dashboard</span>
            </Link>

            {/* 2. Kelola Menu */}
            <Link
              href="/menu"
              prefetch={true}
              className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] py-1 transition-transform active:scale-95 ${
                isMenuActive ? "text-[#8B5E34] font-bold" : "text-[#9A7D60] hover:text-[#2C1D11]"
              }`}
            >
              <div className={`p-1.5 rounded-xl mb-0.5 ${isMenuActive ? "bg-[#DEB887]/35 text-[#8B5E34] border border-[#DEB887] shadow-2xs" : ""}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <span className="text-[9px] tracking-tight">Menu</span>
            </Link>

            {/* 3. Rekap */}
            <Link
              href="/rekap"
              prefetch={true}
              className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] py-1 transition-transform active:scale-95 ${
                isRekapActive ? "text-[#8B5E34] font-bold" : "text-[#9A7D60] hover:text-[#2C1D11]"
              }`}
            >
              <div className={`p-1.5 rounded-xl mb-0.5 ${isRekapActive ? "bg-[#DEB887]/35 text-[#8B5E34] border border-[#DEB887] shadow-2xs" : ""}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <span className="text-[9px] tracking-tight">Rekap</span>
            </Link>

            {/* 4. Semua Transaksi */}
            <Link
              href="/transaksi"
              prefetch={true}
              className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] py-1 transition-transform active:scale-95 ${
                isTransaksiActive ? "text-[#8B5E34] font-bold" : "text-[#9A7D60] hover:text-[#2C1D11]"
              }`}
            >
              <div className={`p-1.5 rounded-xl mb-0.5 ${isTransaksiActive ? "bg-[#DEB887]/35 text-[#8B5E34] border border-[#DEB887] shadow-2xs" : ""}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <span className="text-[9px] tracking-tight">Transaksi</span>
            </Link>
          </>
        ) : (
          /* Cashier: POS Terminal & Rekap */
          <>
            <Link
              href="/pos"
              prefetch={true}
              className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] py-1 transition-transform active:scale-95 ${
                isPosActive ? "text-[#8B5E34] font-bold" : "text-[#9A7D60] hover:text-[#2C1D11]"
              }`}
            >
              <div className={`p-1.5 rounded-xl mb-0.5 ${isPosActive ? "bg-[#DEB887]/35 text-[#8B5E34] border border-[#DEB887] shadow-2xs" : ""}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="text-[9px] tracking-tight">POS</span>
            </Link>

            <Link
              href="/rekap"
              prefetch={true}
              className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] py-1 transition-transform active:scale-95 ${
                isRekapActive ? "text-[#8B5E34] font-bold" : "text-[#9A7D60] hover:text-[#2C1D11]"
              }`}
            >
              <div className={`p-1.5 rounded-xl mb-0.5 ${isRekapActive ? "bg-[#DEB887]/35 text-[#8B5E34] border border-[#DEB887] shadow-2xs" : ""}`}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <span className="text-[9px] tracking-tight">Rekap</span>
            </Link>
          </>
        )}

        {/* Logout (Mobile) */}
        <form onSubmit={handleLogout}>
          <button
            type="submit"
            disabled={isPending}
            className="group flex flex-col items-center justify-center min-w-[48px] min-h-[44px] py-1 px-1.5 rounded-xl text-red-700 hover:bg-red-600 hover:text-white font-semibold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            title="Keluar"
          >
            <div className="p-1.5 rounded-xl mb-0.5 bg-red-50 border border-red-300 text-red-700 group-hover:bg-red-600 group-hover:border-red-600 group-hover:text-white transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>
            <span className="text-[9px] tracking-tight">Keluar</span>
          </button>
        </form>
      </div>
    </nav>
  );
}
