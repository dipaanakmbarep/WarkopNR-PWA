"use client";

/**
 * File ini dibuat untuk: Menangkap error runtime yang tidak tertangani di tingkat App Router agar pengguna mendapat layar pemulihan ramah.
 * Hubungan modul: Dipanggil otomatis oleh Next.js Error Boundary dan mencatat log via logAppError (src/lib/utils/logger.js).
 */

import { useEffect } from "react";
import Link from "next/link";
import { logAppError } from "@/lib/utils/logger";

/**
 * Komponen batas error global yang mencatat insiden ke terminal dan menyediakan tombol pemulihan.
 * @param {{ error: Error & { digest?: string }, reset: Function }} props Objek error dan fungsi reset segmen rute.
 * @returns {JSX.Element} Tampilan kartu peringatan error dengan tombol coba lagi dan tautan beranda.
 */
export default function GlobalRouteError({ error, reset }) {
  // Catat rincian gangguan ke logger terstruktur segera saat komponen error muncul
  useEffect(() => {
    logAppError("AppErrorBoundary", error, "Terjadi gangguan tak terduga pada halaman.");
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] text-[#2C1D11] p-4">
      <div className="w-full max-w-md rounded-2xl bg-white/90 backdrop-blur-md border border-[#DEB887] shadow-xl p-6 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-extrabold text-[#2C1D11]">Terjadi Gangguan Sistem</h1>
          <p className="text-xs text-[#6B4F35] leading-relaxed">
            Halaman mengalami kendala sementara saat memuat data. Silakan muat ulang atau kembali ke beranda.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold transition shadow-2xs"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
