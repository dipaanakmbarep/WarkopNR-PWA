"use client";

/**
 * File ini dibuat untuk: Menampilkan header atas persisten berisi judul halaman dinamis, jam WIB real-time, tombol Panduan (?), dan badge peran.
 * Hubungan modul: Dirender oleh DashboardShell dan membuka komponen HelpGuideModal saat tombol Panduan ditekan.
 */

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { formatJakartaDate, formatJakartaTime } from "@/lib/format";
import AppLogo from "@/components/ui/app-logo";
import HelpGuideModal from "./help-guide-modal";

let cachedSecond = -1;
let cachedTimeStr = "";

/**
 * Mendaftarkan interval 1 detik untuk memperbarui tampilan jam WIB pada header.
 * @param {Function} callback Fungsi re-render yang dipanggil tiap detik.
 * @returns {Function} Fungsi cleanup penghenti interval.
 */
function subscribeClock(callback) {
  const timer = setInterval(callback, 1000);
  return () => clearInterval(timer);
}

/**
 * Mengembalikan string jam WIB terbaru (di-cache per detik agar useSyncExternalStore tetap stabil).
 * @returns {string} String waktu berformat "HH:mm:ss WIB".
 */
function getJakartaTimeSnapshot() {
  const currentSecond = Math.floor(Date.now() / 1000);
  if (currentSecond !== cachedSecond) {
    cachedSecond = currentSecond;
    cachedTimeStr = formatJakartaTime(new Date(currentSecond * 1000));
  }
  return cachedTimeStr;
}

/**
 * Snapshot waktu sisi server (kosong) agar markup SSR konsisten sebelum hidrasi jam client.
 * @returns {string} String kosong saat SSR.
 */
function getServerTimeSnapshot() {
  return "";
}

/**
 * Komponen header utama aplikasi pada area konten kanan.
 * @param {object} props Data profil, email operator, serta callback drawer mobile/sidebar.
 * @returns {JSX.Element} Bilah header sticky aplikasi.
 */
export default function AppHeader({
  profile,
  email,
  isCollapsed = false,
  onToggleCollapse,
  onOpenMobileDrawer,
}) {
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const pathname = usePathname();
  const isOwner = profile?.role === "owner";
  const roleLabel = isOwner ? "OWNER" : "KASIR";
  const roleBadgeStyle = isOwner
    ? "bg-[#DEB887]/35 text-[#3B2616] border-[#8B5E34]/45"
    : "bg-[#FAF6F0] text-[#6B4F35] border-[#DEB887]";

  const todayFormatted = formatJakartaDate(new Date());
  const liveTimeWib = useSyncExternalStore(
    subscribeClock,
    getJakartaTimeSnapshot,
    getServerTimeSnapshot
  );

  let pageTitle = "Dashboard";
  let pageBadge = "Ringkasan";

  if (pathname.startsWith("/pos")) {
    pageTitle = "Halaman POS";
    pageBadge = "Kasir";
  } else if (pathname.startsWith("/rekap")) {
    pageTitle = "Rekap Penjualan";
    pageBadge = isOwner ? "Semua Kasir" : "Kasir Saya";
  } else if (pathname.startsWith("/menu")) {
    pageTitle = "Kelola Menu";
    pageBadge = "Owner";
  } else if (pathname.startsWith("/transaksi")) {
    pageTitle = "Manajemen Transaksi";
    pageBadge = "Owner";
  }

  return (
    <header className="w-full h-[68px] border-b border-[#DEB887]/50 bg-white/85 backdrop-blur-[22px] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 shadow-xs text-[#2C1D11]">
      {/* Left: Mobile Drawer Trigger / Desktop Title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          className="md:hidden p-2 -ml-1 rounded-xl text-[#2C1D11] hover:bg-[#DEB887]/20 active:scale-95 transition-all cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-[#2C1D11]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Mobile Logo Indicator */}
        <AppLogo size={32} className="md:hidden" />

        {/* Desktop Collapse Trigger (when sidebar is collapsed) */}
        {isCollapsed && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="hidden md:flex p-1.5 rounded-lg text-[#6B4F35] hover:bg-[#DEB887]/20 transition-colors cursor-pointer mr-1"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}

        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-extrabold text-[#2C1D11] tracking-tight flex items-center gap-2 truncate">
            <span className="truncate">{pageTitle}</span>
            <span className="hidden sm:inline-block text-[11px] px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#FAF6F0] border border-[#DEB887]/50 text-[#6B4F35] shrink-0">
              {pageBadge}
            </span>
          </h2>
          <p className="text-[11px] text-[#6B4F35] hidden sm:block truncate">
            {todayFormatted}
          </p>
        </div>
      </div>

      {/* Right Area: Live Clock, Help, Status & Role */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Live Clock WIB (Tampil pada desktop/tablet agar layar kecil tetap lega) */}
        <div
          className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF6F0] border border-[#DEB887]/60 text-[11px] text-[#6B4F35] shadow-2xs"
          title={`Waktu Server Lokal: ${todayFormatted}`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-3.5 h-3.5 text-[#8B5E34] shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span suppressHydrationWarning className="font-mono tabular-nums font-bold text-[#2C1D11]">
            {liveTimeWib || "--:--:-- WIB"}
          </span>
        </div>

        {/* Tombol Panduan Sistem */}
        <button
          type="button"
          onClick={() => setIsGuideOpen(true)}
          aria-label="Buka Panduan Sistem"
          title="Panduan Sistem"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white hover:bg-[#DEB887]/20 border border-[#DEB887]/70 text-[11px] font-bold text-[#4A321F] transition-colors cursor-pointer shadow-2xs"
        >
          <span className="w-4 h-4 rounded-full bg-[#8B5E34] text-white text-[10px] font-mono flex items-center justify-center leading-none">
            ?
          </span>
          <span className="hidden sm:inline">Panduan</span>
        </button>

        {/* Live System Indicator */}
        <div className="hidden xs:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF6F0] border border-[#DEB887]/50 text-[11px] text-[#6B4F35]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
          <span className="font-semibold">Online</span>
        </div>

        {/* Role Badge Pill */}
        <div className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border flex items-center gap-1.5 shadow-2xs ${roleBadgeStyle}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isOwner ? "bg-[#8B5E34]" : "bg-[#A67645]"}`} />
          <span>{roleLabel}</span>
        </div>

        {/* User Initial Avatar */}
        <div
          className="w-8 h-8 rounded-full bg-[#DEB887]/40 border border-[#DEB887] text-[#2C1D11] flex items-center justify-center font-bold text-xs uppercase shadow-2xs"
          title={`${profile?.display_name || email} (${roleLabel})`}
        >
          {(profile?.display_name || email || "U").charAt(0)}
        </div>
      </div>

      <HelpGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        role={profile?.role}
      />
    </header>
  );
}
