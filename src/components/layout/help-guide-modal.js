"use client";

/**
 * File ini dibuat untuk: Menampilkan popup panduan operasional interaktif (?) yang isinya disesuaikan dengan peran Owner atau Kasir.
 * Hubungan modul: Dibuka dari AppHeader dan memanfaatkan portal Modal (src/components/ui/modal.js) serta ENABLE_OFFLINE_SYNC.
 */

import Modal from "@/components/ui/modal";
import { ENABLE_OFFLINE_SYNC } from "@/lib/config/features";

const OWNER_SECTIONS = [
  {
    step: "1",
    title: "Dashboard (/)",
    desc: "Pantau ringkasan omzet harian/mingguan, perbandingan pembayaran Tunai vs QRIS, grafik penjualan, dan transaksi terbaru.",
  },
  {
    step: "2",
    title: "Kelola Menu (/menu)",
    desc: "Tambah produk baru atau tekan Edit Menu untuk ubah nama, kategori slug, harga, stok langsung, deskripsi, foto (menu-images), dan status aktif. Atur varian serta stok cepat (+/-) secara atomik.",
  },
  {
    step: "3",
    title: "Rekap Penjualan (/rekap)",
    desc: "Tinjau ringkasan omzet berdasarkan rentang tanggal WIB, klik Refresh untuk data terbaru, lalu unduh laporan resmi ke format PDF atau Excel.",
  },
  {
    step: "4",
    title: "Semua Transaksi (/transaksi)",
    desc: "Cari dan filter riwayat transaksi seluruh kasir berdasarkan tanggal dan metode (Tunai/QRIS), cek Uang Diterima & Kembalian, serta audit foto bukti bayar QRIS.",
  },
];

const KASIR_SECTIONS = [
  {
    step: "1",
    title: "Halaman POS (/pos)",
    desc: "Cari atau filter menu berdasarkan kategori, pilih varian rasa/suhu dan tulis catatan pesanan, lalu lanjutkan checkout.",
    bullets: [
      "Pembayaran Tunai: masukkan nominal uang diterima dan sistem menghitung kembalian otomatis.",
      "Pembayaran QRIS: wajib mengunggah foto bukti transaksi sebelum konfirmasi bayar.",
      "Cetak Struk Thermal: tersedia format struk 58mm maupun 80mm segera setelah pembayaran berhasil.",
    ],
  },
  {
    step: "2",
    title: "Rekap Penjualan (/rekap)",
    desc: "Pantau ringkasan penjualan shift pribadi berdasarkan rentang tanggal WIB serta ekspor laporan ke PDF/Excel bila diperlukan.",
  },
];

/**
 * Komponen modal panduan cepat fitur aplikasi untuk membantu pengguna baru saat presentasi atau operasional harian.
 * @param {{ isOpen: boolean, onClose: Function, role?: string }} props Status buka modal, handler tutup, dan role user.
 * @returns {JSX.Element|null} Dialog panduan berbasis portal atau null saat tertutup.
 */
export default function HelpGuideModal({ isOpen, onClose, role }) {
  if (!isOpen) return null;

  const isOwner = role === "owner";
  const sections = isOwner ? OWNER_SECTIONS : KASIR_SECTIONS;
  const connectionModeLabel = ENABLE_OFFLINE_SYNC
    ? "Hybrid Offline-Sync Aktif"
    : "Online Real-Time · Atomic RPC";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      backdropClassName="bg-[#2C1D11]/45 backdrop-blur-sm"
      ariaLabelledBy="help-guide-title"
    >
      <div className="bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl w-full max-w-lg max-h-[88vh] overflow-y-auto border border-[#DEB887] animate-modal-card text-[#2C1D11]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DEB887]/35 bg-white/90 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FAF6F0] border border-[#DEB887] text-[#8B5E34] flex items-center justify-center font-extrabold text-sm">
              ?
            </div>
            <div>
              <h2 id="help-guide-title" className="text-base font-bold text-[#2C1D11] tracking-tight">
                Panduan Operasional Warkop NR
              </h2>
              <p className="text-[11px] text-[#6B4F35]">
                Mode Akses: <span className="font-bold text-[#8B5E34]">{isOwner ? "Owner" : "Kasir"}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan sistem"
            className="p-1.5 rounded-xl text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-transparent hover:border-[#DEB887]/50 transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-3.5">
          {sections.map((item) => (
            <div
              key={item.step}
              className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-[#8B5E34] text-white text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                  {item.step}
                </span>
                <h3 className="text-xs font-bold text-[#2C1D11]">{item.title}</h3>
              </div>
              <p className="text-xs text-[#6B4F35] leading-relaxed pl-7">{item.desc}</p>
              {item.bullets && (
                <ul className="pl-11 pr-2 space-y-1 list-disc text-[11px] text-[#4A321F]">
                  {item.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          {/* Aturan Penting Transaksi Atomik */}
          <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-300/80 text-xs text-amber-950 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <span>Transaksi Atomik &amp; Integritas Stok</span>
            </p>
            <p className="text-[11px] leading-relaxed text-amber-900">
              Setiap transaksi diproses langsung melalui fungsi database atomik: stok menu otomatis berkurang sesuai kuantitas terjual dan kembalian tunai dihitung server secara akurat.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#DEB887]/35 bg-[#FAF6F0]/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] text-[#6B4F35]">
            <span className="font-mono font-semibold text-[#2C1D11]">Warkop NR POS PWA v0.1.0</span>
            <span className="px-2 py-0.5 rounded-full bg-white border border-[#DEB887] text-[10px] font-semibold text-[#8B5E34]">
              {connectionModeLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            Mengerti
          </button>
        </div>
      </div>
    </Modal>
  );
}
