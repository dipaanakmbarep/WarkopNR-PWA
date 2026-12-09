"use client";

/**
 * File ini dibuat untuk: Menyediakan tombol keluar (Logout) yang memanggil Server Action logoutAction dengan status loading aman.
 * Hubungan modul: Digunakan di AppSidebar dan MobileDrawer serta memanggil logoutAction (src/app/actions/auth.js).
 */

import { useActionState } from "react";
import { logoutAction } from "@/app/actions/auth";

/**
 * Komponen tombol submit form untuk mengakhiri sesi pengguna secara bersih.
 * @param {{ compact?: boolean }} props Opsi ukuran tombol ringkas untuk sidebar.
 * @returns {JSX.Element} Form tombol keluar sistem.
 */
export default function LogoutButton({ compact = false }) {
  const [, formAction, isPending] = useActionState(logoutAction, null);

  return (
    <form action={formAction} className="w-full">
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
