/**
 * File ini dibuat untuk: Menampilkan panel informasi status infrastruktur database, keamanan RLS, dan mode transaksi pada Dashboard.
 * Hubungan modul: Dirender oleh src/app/(authenticated)/page.js serta membaca flag ENABLE_OFFLINE_SYNC.
 */

import { ENABLE_OFFLINE_SYNC } from "@/lib/config/features";

/**
 * Komponen kartu status sistem di bagian bawah Dashboard Owner.
 * @returns {JSX.Element} Grid 4 kartu status arsitektur aplikasi.
 */
export default function SystemSyncInfo() {
  return (
    <div
      className="bg-white/85 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-[#DEB887]/50 shadow-md text-[#2C1D11] animate-card-swipe"
      style={{ "--stagger-index": 7 }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-[#DEB887]/30 mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#2C1D11] tracking-tight">
            Informasi Sinkronisasi &amp; Status Sistem
          </h3>
          <p className="text-[11px] text-[#6B4F35]">
            Status audit infrastruktur lokal dan mekanisme integritas data
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887] self-start sm:self-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34] animate-pulse" />
          Sistem Siap Operasi
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Param 1: Database Engine */}
        <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
          <div className="flex items-center justify-between text-[#6B4F35] mb-1">
            <span className="font-semibold text-[10px] uppercase tracking-wider">Database Engine</span>
            <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
          </div>
          <p className="font-bold text-[#2C1D11] text-sm">PostgreSQL 17</p>
          <p className="text-[11px] text-[#6B4F35] mt-1 font-mono">Supabase Local (Port 54322)</p>
        </div>

        {/* Param 2: Keamanan Akses */}
        <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
          <div className="flex items-center justify-between text-[#6B4F35] mb-1">
            <span className="font-semibold text-[10px] uppercase tracking-wider">Keamanan Akses</span>
            <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
          </div>
          <p className="font-bold text-[#2C1D11] text-sm">RLS Aktif (Owner)</p>
          <p className="text-[11px] text-[#6B4F35] mt-1">Multi-kasir isolation rule</p>
        </div>

        {/* Param 3: Mode Transaksi / Cache */}
        <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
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
        <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40">
          <div className="flex items-center justify-between text-[#6B4F35] mb-1">
            <span className="font-semibold text-[10px] uppercase tracking-wider">Integritas Transaksi</span>
            <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
          </div>
          <p className="font-bold text-[#2C1D11] text-sm">Atomic POS Check</p>
          <p className="text-[11px] text-[#6B4F35] mt-1">UUID &amp; Stock safe</p>
        </div>
      </div>
    </div>
  );
}

