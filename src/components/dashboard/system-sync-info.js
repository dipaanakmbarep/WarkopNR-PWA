"use client";

/**
 * File ini dibuat untuk: Menampilkan panel informasi status teknis sistem secara ringkas (tertutup/minimized secara default) pada bagian bawah Dashboard Owner.
 * Hubungan modul: Dirender oleh src/app/(authenticated)/page.js serta membaca flag ENABLE_OFFLINE_SYNC.
 */

import { useState } from "react";
import { ENABLE_OFFLINE_SYNC } from "@/lib/config/features";

/**
 * Komponen panel akordeon status sistem di bagian bawah Dashboard Owner.
 * Tertutup secara default (`isOpen = false`) agar layar presentasi fokus pada metrik bisnis,
 * dan dapat dibuka sewaktu-waktu melalui tombol "Lihat Detail".
 * @returns {JSX.Element} Bar ringkas status sistem dengan rincian collapsible.
 */
export default function SystemSyncInfo() {
  // Default tertutup agar tampilan Dashboard bersih saat presentasi
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="bg-white/75 backdrop-blur-md rounded-xl px-4 py-2.5 border border-[#DEB887]/40 shadow-2xs text-[#2C1D11] animate-card-swipe transition-all"
      style={{ "--stagger-index": 7 }}
    >
      {/* Bar ringkas yang selalu terlihat di bagian bawah Dashboard */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#8B5E34]/80 shrink-0" />
          <span className="text-xs font-semibold text-[#6B4F35] truncate">
            Informasi Teknis Sistem
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls="system-sync-details"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF6F0] hover:bg-[#DEB887]/25 border border-[#DEB887]/60 text-[11px] font-semibold text-[#4A321F] transition-colors cursor-pointer shrink-0"
        >
          <span>{isOpen ? "Tutup" : "Lihat Detail"}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`w-3.5 h-3.5 text-[#8B5E34] transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Rincian arsitektur sistem — hanya dirender saat pengguna membuka panel */}
      {isOpen && (
        <div id="system-sync-details" className="mt-3 pt-3.5 border-t border-[#DEB887]/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#2C1D11]">
              Status Arsitektur &amp; Integritas
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34] animate-pulse" />
              Sistem Siap Operasi
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Param 1: Database Engine */}
            <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
              <div className="flex items-center justify-between text-[#6B4F35] mb-1">
                <span className="font-semibold text-[10px] uppercase tracking-wider">Database Engine</span>
                <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
              </div>
              <p className="font-bold text-[#2C1D11] text-sm">PostgreSQL 17</p>
              <p className="text-[11px] text-[#6B4F35] mt-1">Server Terpusat &amp; Terkelola</p>
            </div>

            {/* Param 2: Keamanan Akses */}
            <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
              <div className="flex items-center justify-between text-[#6B4F35] mb-1">
                <span className="font-semibold text-[10px] uppercase tracking-wider">Keamanan Akses</span>
                <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
              </div>
              <p className="font-bold text-[#2C1D11] text-sm">RLS Aktif (Owner)</p>
              <p className="text-[11px] text-[#6B4F35] mt-1">Isolasi data per peran</p>
            </div>

            {/* Param 3: Mode Transaksi (sembunyikan istilah offline/IndexedDB saat flag false) */}
            <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
              <div className="flex items-center justify-between text-[#6B4F35] mb-1">
                <span className="font-semibold text-[10px] uppercase tracking-wider">
                  {ENABLE_OFFLINE_SYNC ? "PWA Cache & Queue" : "Mode Transaksi"}
                </span>
                <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
              </div>
              <p className="font-bold text-[#2C1D11] text-sm">
                {ENABLE_OFFLINE_SYNC ? "IndexedDB Ready" : "Online Real-Time"}
              </p>
              <p className="text-[11px] text-[#6B4F35] mt-1 font-mono">
                {ENABLE_OFFLINE_SYNC ? "warkopnr-pos-db" : "Atomic RPC Mode"}
              </p>
            </div>

            {/* Param 4: Integritas Transaksi */}
            <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
              <div className="flex items-center justify-between text-[#6B4F35] mb-1">
                <span className="font-semibold text-[10px] uppercase tracking-wider">Integritas Transaksi</span>
                <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
              </div>
              <p className="font-bold text-[#2C1D11] text-sm">Atomic POS Check</p>
              <p className="text-[11px] text-[#6B4F35] mt-1">Validasi stok &amp; harga server</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

