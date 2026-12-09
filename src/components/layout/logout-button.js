"use client";

/**
 * File ini dibuat untuk: Menyediakan tombol keluar (Logout) yang memanggil Server Action logoutAction dengan status loading aman.
 * Hubungan modul: Digunakan di AppSidebar dan MobileDrawer serta memanggil logoutAction (src/app/actions/auth.js).
 */

import { useState } from "react";
import { logoutAction } from "@/app/actions/auth";

/**
 * Komponen tombol submit form untuk mengakhiri sesi pengguna secara bersih dan mereset Router Cache client.
 * @param {{ compact?: boolean, onBeforeLogout?: Function }} props Opsi ukuran tombol ringkas dan callback pembersih overlay sebelum logout.
 * @returns {JSX.Element} Form tombol keluar sistem.
 */
export default function LogoutButton({ compact = false, onBeforeLogout }) {
  const [isPending, setIsPending] = useState(false);

  // Tangani submit logout dengan pembersihan drawer/overflow dan navigasi penuh window.location.assign
  const handleLogout = async (e) => {
    e.preventDefault();
    if (isPending) return;
    setIsPending(true);

    // Tutup drawer atau modal yang masih terbuka dan pastikan body tidak terkunci overflow: hidden
    onBeforeLogout?.();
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
      // Lakukan full page reload ke /login untuk menghapus total React/Next Client Router Cache & Activity state
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    }
  };

  return (
    <form onSubmit={handleLogout} className="w-full">
      <button
        type="submit"
        disabled={isPending}
        title="Keluar dari sistem"
        className={`w-full rounded-xl transition-all duration-150 cursor-pointer flex items-center justify-center gap-2 border bg-red-50/90 hover:bg-red-600 active:bg-red-700 border-red-300 hover:border-red-600 text-red-700 hover:text-white text-xs font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed ${
          compact ? "py-2 px-3" : "py-2.5 px-4"
        }`}
      >
        {isPending ? (
          <>
            <svg
              className="animate-spin h-3.5 w-3.5 text-current shrink-0"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span>Keluar...</span>
          </>
        ) : (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 text-current shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span>Keluar (Logout)</span>
          </>
        )}
      </button>
    </form>
  );
}
