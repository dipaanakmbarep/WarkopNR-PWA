"use client";

/**
 * File ini dibuat untuk: Menyediakan laci navigasi samping (drawer) pada perangkat mobile yang dibuka melalui tombol hamburger header.
 * Hubungan modul: Dirender oleh DashboardShell dan memuat tautan peran Owner/Kasir, AppLogo, serta LogoutButton.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./logout-button";
import AppLogo from "@/components/ui/app-logo";

/**
 * Komponen drawer navigasi mobile beserta overlay backdrop dan informasi operator aktif.
 * @param {{ isOpen: boolean, onClose: Function, profile: object, email: string }} props Status drawer dan data user.
 * @returns {JSX.Element|null} Panel drawer geser kiri atau null saat tertutup.
 */
export default function MobileDrawer({
  isOpen,
  onClose,
  profile,
  email,
}) {
  const pathname = usePathname();
  const isOwner = profile?.role === "owner";
  const roleLabel = isOwner ? "Owner" : "Kasir";
  const roleBadgeStyle = isOwner
    ? "bg-amber-100 text-amber-900 border-amber-300"
    : "bg-[#DEB887]/30 text-[#3B2616] border-[#DEB887]";

  const isDashboardActive = pathname === "/";
  const isPosActive = pathname.startsWith("/pos");
  const isRekapActive = pathname.startsWith("/rekap");
  const isMenuActive = pathname.startsWith("/menu");
  const isTransaksiActive = pathname.startsWith("/transaksi");

  if (!isOpen) return null;

  return (
    <div className="md:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu Navigasi Mobile">
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-[#2C1D11]/45 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Content */}
      <div className="relative w-4/5 max-w-[280px] bg-white/95 backdrop-blur-[24px] border-r border-[#DEB887] shadow-2xl flex flex-col justify-between p-5 z-10 drawer-enter text-[#2C1D11]">
        <div>
          {/* Header & Brand */}
          <div className="flex items-center justify-between pb-5 border-b border-[#DEB887]/40">
            <div className="flex items-center gap-3">
              <AppLogo size={40} />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold tracking-tight text-[#2C1D11] text-base">Warkop NR</span>
                  <span className="w-2 h-2 rounded-full bg-[#8B5E34] animate-pulse" />
                </div>
                <p className="text-[11px] text-[#6B4F35] font-medium">Point of Sale System</p>
              </div>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 transition-colors cursor-pointer"
              aria-label="Tutup menu navigasi"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="mt-5 space-y-1.5" aria-label="Mobile Drawer Menu">
            {isOwner ? (
              <>
                {/* 1. Dashboard */}
                <Link
                  href="/"
                  prefetch={true}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isDashboardActive
                      ? "bg-[#DEB887]/35 text-[#2C1D11] font-bold border border-[#DEB887] shadow-xs"
                      : "text-[#6B4F35] hover:bg-[#DEB887]/15 hover:text-[#2C1D11]"
                  }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 ${isDashboardActive ? "text-[#8B5E34]" : "text-[#9A7D60]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  <span>Dashboard</span>
                </Link>

                {/* 2. Kelola Menu */}
                <Link
                  href="/menu"
                  prefetch={true}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isMenuActive
                      ? "bg-[#DEB887]/35 text-[#2C1D11] font-bold border border-[#DEB887] shadow-xs"
                      : "text-[#6B4F35] hover:bg-[#DEB887]/15 hover:text-[#2C1D11]"
                  }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 ${isMenuActive ? "text-[#8B5E34]" : "text-[#9A7D60]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <span>Kelola Menu</span>
                </Link>

                {/* 3. Rekap */}
                <Link
                  href="/rekap"
                  prefetch={true}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isRekapActive
                      ? "bg-[#DEB887]/35 text-[#2C1D11] font-bold border border-[#DEB887] shadow-xs"
                      : "text-[#6B4F35] hover:bg-[#DEB887]/15 hover:text-[#2C1D11]"
                  }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 ${isRekapActive ? "text-[#8B5E34]" : "text-[#9A7D60]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span>Rekap</span>
                </Link>

                {/* 4. Semua Transaksi */}
                <Link
                  href="/transaksi"
                  prefetch={true}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isTransaksiActive
                      ? "bg-[#DEB887]/35 text-[#2C1D11] font-bold border border-[#DEB887] shadow-xs"
                      : "text-[#6B4F35] hover:bg-[#DEB887]/15 hover:text-[#2C1D11]"
                  }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 ${isTransaksiActive ? "text-[#8B5E34]" : "text-[#9A7D60]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                  </svg>
                  <span>Semua Transaksi</span>
                </Link>
              </>
            ) : (
              /* Cashier: Halaman POS & Rekap */
              <>
                {/* 1. Halaman POS */}
                <Link
                  href="/pos"
                  prefetch={true}
                  onClick={onClose}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isPosActive
                      ? "bg-[#DEB887]/35 text-[#2C1D11] font-bold border border-[#DEB887] shadow-xs"
                      : "text-[#6B4F35] hover:bg-[#DEB887]/15 hover:text-[#2C1D11]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 ${isPosActive ? "text-[#8B5E34]" : "text-[#9A7D60]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    <span>Halaman POS</span>
                  </div>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-medium ${isPosActive ? "bg-[#8B5E34] text-white" : "bg-[#DEB887]/30 text-[#3B2616]"}`}>
                    Kasir
                  </span>
                </Link>

                {/* 2. Rekap */}
                <Link
                  href="/rekap"
                  prefetch={true}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isRekapActive
                      ? "bg-[#DEB887]/35 text-[#2C1D11] font-bold border border-[#DEB887] shadow-xs"
                      : "text-[#6B4F35] hover:bg-[#DEB887]/15 hover:text-[#2C1D11]"
                  }`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 shrink-0 ${isRekapActive ? "text-[#8B5E34]" : "text-[#9A7D60]"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span>Rekap</span>
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Bottom User Area */}
        <div className="pt-4 border-t border-[#DEB887]/40 space-y-3">
          {/* User Profile Card */}
          <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 backdrop-blur-md">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-[#9A7D60] uppercase tracking-wider font-semibold">Operator</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleBadgeStyle}`}>
                {roleLabel}
              </span>
            </div>
            <p className="text-xs font-bold text-[#2C1D11] truncate" title={profile?.display_name || email}>
              {profile?.display_name || "Kasir Warkop"}
            </p>
            <p className="text-[10px] font-mono text-[#6B4F35] truncate" title={email}>
              {email}
            </p>
          </div>

          {/* Logout Button */}
          <LogoutButton compact={false} onBeforeLogout={onClose} />
        </div>
      </div>
    </div>
  );
}
