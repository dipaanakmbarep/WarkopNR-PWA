"use client";

/**
 * File ini dibuat untuk: Merender grid responsif seluruh kartu menu yang lolos filter pencarian/kategori pada terminal POS.
 * Hubungan modul: Dirender oleh POSLayout dan membungkus daftar MenuCard dengan pembatasan stagger animasi maks 12 item.
 */

import MenuCard from "./menu-card";

/**
 * Komponen grid katalog menu POS beserta tampilan empty-state bila pencarian tidak menemukan hasil.
 * @param {{ menus: Array<object>, cartMap: Record<string, number>, onAddToCart: Function }} props Daftar menu terfilter, peta jumlah di keranjang, dan callback tambah.
 * @returns {JSX.Element} Grid kartu menu POS atau kartu kosong.
 */
export default function MenuCatalog({
  menus,
  cartMap,
  onAddToCart,
}) {
  if (menus.length === 0) {
    return (
      <div
        className="bg-white/85 backdrop-blur-md rounded-2xl p-8 sm:p-12 text-center border border-[#DEB887]/50 flex flex-col items-center justify-center shadow-md text-[#2C1D11] animate-card-swipe"
        style={{ "--stagger-index": 1 }}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#FAF6F0] text-[#8B5E34] border border-[#DEB887]/50 flex items-center justify-center mb-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-sm font-bold text-[#2C1D11] mb-1">Menu Tidak Ditemukan</p>
        <p className="text-xs text-[#6B4F35] max-w-sm">
          Tidak ada menu yang sesuai dengan kata kunci pencarian atau filter yang dipilih.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
      {menus.map((menu, index) => (
        <MenuCard
          key={menu.id}
          menu={menu}
          cartQuantity={cartMap[menu.id] || 0}
          staggerIndex={Math.min(index + 1, 12)}
          onAddToCart={onAddToCart}
        />
      ))}
    </div>
  );
}
