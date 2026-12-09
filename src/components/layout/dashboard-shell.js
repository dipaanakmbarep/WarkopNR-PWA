"use client";

/**
 * File ini dibuat untuk: Menyediakan kerangka tata letak persisten seluruh halaman terautentikasi dengan animasi transisi antar-halaman.
 * Hubungan modul: Dipanggil oleh src/app/(authenticated)/layout.js; menggabungkan AppSidebar, AppHeader, MobileDrawer, MobileBottomNav, dan ToastProvider.
 */

import { useState } from "react";
import { usePathname } from "next/navigation";
import AppSidebar from "./app-sidebar";
import AppHeader from "./app-header";
import MobileDrawer from "./mobile-drawer";
import MobileBottomNav from "./mobile-bottom-nav";
import { ToastProvider } from "@/components/ui/toast";

/**
 * Komponen pembungkus layout utama agar sidebar & header tetap menetap sementara konten rute berpindah mulus.
 * @param {{ profile: object, email: string, children: React.ReactNode }} props Profil pengguna dan konten halaman aktif.
 * @returns {JSX.Element} Kerangka shell responsif lengkap dengan provider toast notifikasi.
 */
export default function DashboardShell({ profile, email, children }) {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const pathname = usePathname();

  const openMobileDrawer = () => setIsMobileDrawerOpen(true);
  const closeMobileDrawer = () => setIsMobileDrawerOpen(false);

  return (
    <ToastProvider>
      <div className="min-h-screen flex flex-col md:flex-row bg-[#FDFBF7] text-[#2C1D11] relative overflow-x-hidden">
      {/* Background Ambient Radial Glows */}
      <div className="fixed top-1/4 left-1/3 w-[500px] h-[500px] bg-[#DEB887]/15 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-10 right-1/4 w-[450px] h-[450px] bg-[#8B5E34]/8 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed top-10 right-10 w-[350px] h-[350px] bg-[#DEB887]/10 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* 1. Desktop & Tablet Sidebar (Fixed 240px) */}
      <AppSidebar
        profile={profile}
        email={email}
      />

      {/* 2. Mobile Drawer Navigation */}
      <MobileDrawer
        isOpen={isMobileDrawerOpen}
        onClose={closeMobileDrawer}
        profile={profile}
        email={email}
      />

      {/* 3. Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col md:pl-[240px]">
        {/* App Top Header (~68px) */}
        <AppHeader
          profile={profile}
          email={email}
          onOpenMobileDrawer={openMobileDrawer}
        />

        {/* Dynamic Page Children with GPU-Accelerated Route Animation */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 md:pb-10">
          <div key={pathname} className="animate-route-enter">
            {children}
          </div>
        </main>
      </div>

      {/* 4. Mobile Bottom Navigation */}
      <MobileBottomNav profile={profile} />
    </div>
    </ToastProvider>
  );
}
