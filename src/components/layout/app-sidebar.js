"use client";

/**
 * File ini dibuat untuk: Menampilkan bilah navigasi samping tetap (desktop/tablet) yang menyesuaikan menu berdasarkan peran Owner atau Kasir.
 * Hubungan modul: Dirender oleh DashboardShell dan memakai AppLogo serta LogoutButton.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./logout-button";
import AppLogo from "@/components/ui/app-logo";

/**
 * Komponen sidebar kiri aplikasi untuk navigasi utama Owner (4 rute) dan Kasir (2 rute).
 * @param {{ profile: object, email: string }} props Profil aktif dan email pengguna.
 * @returns {JSX.Element} Panel sidebar fixed di sisi kiri layar desktop.
 */
export default function AppSidebar({ profile, email }) {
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

  return (
    <aside
      className="hidden md:flex flex-col shrink-0 fixed top-0 left-0 bottom-0 h-screen h-[100dvh] w-[240px] z-30 border-r border-[#DEB887]/50 bg-white/85 backdrop-blur-[22px] p-4 lg:p-5 justify-between shadow-lg overflow-y-auto no-scrollbar text-[#2C1D11]"
    >
      {/* Top Brand Header */}
      <div className="w-full">
        <div className="flex items-center gap-2.5 pb-3.5 border-b border-[#DEB887]/40">
          <AppLogo size={36} priority={true} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold tracking-tight text-[#2C1D11] text-sm truncate">
                Warkop NR
              </span>
              <span className="w-2 h-2 rounded-full bg-[#8B5E34] animate-pulse shrink-0" />
            </div>
            <p className="text-[10px] text-[#6B4F35] font-medium truncate">Point of Sale System</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="mt-3.5 space-y-1 w-full" aria-label="Sidebar Menu">
          {isOwner ? (
            <>
              {/* 1. Dashboard */}
              <Link
                href="/"
                prefetch={true}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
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
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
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
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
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
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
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
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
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
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${isPosActive ? "bg-[#8B5E34] text-white" : "bg-[#DEB887]/30 text-[#3B2616]"}`}>
                  Kasir
                </span>
              </Link>

              {/* 2. Rekap */}
              <Link
                href="/rekap"
                prefetch={true}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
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

      {/* Bottom User Area & Logout */}
      <div className="pt-3 border-t border-[#DEB887]/40 w-full space-y-2">
        {/* User Card */}
        <div className="p-2.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 backdrop-blur-md">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] text-[#9A7D60] uppercase tracking-wider font-semibold">Operator</span>
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${roleBadgeStyle}`}>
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
        <LogoutButton compact />
      </div>
    </aside>
  );
}
