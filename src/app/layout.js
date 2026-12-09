/**
 * File ini dibuat untuk: Mendefinisikan Root Layout HTML, pemuatan font Inter, metadata aplikasi, dan registrasi Service Worker global.
 * Hubungan modul: Membungkus seluruh halaman Next.js App Router serta mengimpor globals.css dan ServiceWorkerRegister.
 */

import { Inter } from "next/font/google";
import "./globals.css";
import ServiceWorkerRegister from "@/components/pwa/service-worker-register";
import AppSplashScreen from "@/components/ui/app-splash-screen";

// Muat Google Font Inter agar tipografi antarmuka dan angka transaksi terbaca jelas
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata = {
  title: "Warkop NR — Point of Sale",
  description: "Internal POS Application for Warkop NR - Offline First",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Warkop NR POS",
  },
};

export const viewport = {
  themeColor: "#8B5E34",
};

/**
 * Komponen RootLayout utama aplikasi yang merender struktur HTML dasar dan konten halaman aktif.
 * @param {{ children: React.ReactNode }} props Konten rute Next.js yang sedang dirender.
 * @returns {JSX.Element} Elemen root HTML beserta registrasi worker latar belakang.
 */
export default function RootLayout({ children }) {
  return (
    <html lang="id" className={inter.variable}>
      <body className={`${inter.className} antialiased selection:bg-[#DEB887]/35 selection:text-[#2C1D11]`}>
        {/* Daftarkan Service Worker secara aman jika fitur aktif */}
        <ServiceWorkerRegister />
        {/* Gerbang pembuka global: tampil pertama kali saat tab/sesi baru dibuka di rute mana pun */}
        <AppSplashScreen />
        {children}
      </body>
    </html>
  );
}
