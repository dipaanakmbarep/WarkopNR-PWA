"use client";

/**
 * File ini dibuat untuk: Menampilkan kartu satuan produk pada katalog POS lengkap dengan info stok, jumlah varian, harga mulai, dan tombol tambah.
 * Hubungan modul: Dirender oleh MenuCatalog di halaman /pos dengan dukungan animasi swipe berurutan (--stagger-index).
 */

import { memo } from "react";
import { formatRupiah } from "@/lib/format";

/**
 * Komponen kartu menu individual pada terminal kasir POS (ter-memoize agar tidak re-render massal saat keranjang berubah).
 * @param {{ menu: object, cartQuantity?: number, staggerIndex?: number, onAddToCart: Function }} props Data menu dan handler tambah ke keranjang.
 * @returns {JSX.Element} Kartu menu POS interaktif.
 */
const MenuCard = memo(function MenuCard({ menu, cartQuantity = 0, staggerIndex = 0, onAddToCart }) {
  const activeVariants = (menu.menu_variants || []).filter((v) => v.is_active);
  const hasVariants = activeVariants.length > 0;

  const isOutOfStock = menu.stock <= 0;
  const isMaxStockReached = cartQuantity >= menu.stock;
  const canAdd = !isOutOfStock && !isMaxStockReached;

  // Determine starting price
  const displayPrice = hasVariants
    ? Math.min(...activeVariants.map((v) => Number(v.price) || 0))
    : Number(menu.price) || 0;

  return (
    <div
      style={{ "--stagger-index": staggerIndex }}
      className={`rounded-2xl p-4 border transition-all flex flex-col justify-between relative overflow-hidden group shadow-md interactive-card animate-card-swipe ${
        isOutOfStock
          ? "opacity-60 border-rose-200 bg-rose-50/50 backdrop-blur-md text-[#2C1D11]"
          : "bg-white/85 backdrop-blur-md border border-[#DEB887]/50 hover:border-[#DEB887] hover:shadow-xl text-[#2C1D11]"
      }`}
    >
      <div>
        {/* Header: Menu Icon & Badges */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center text-[#8B5E34] shrink-0 transition-transform duration-300 group-hover:scale-108">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>

          <div className="flex flex-col items-end gap-1">
            {/* Stock Badge */}
            {isOutOfStock ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300 font-mono">
                Habis
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/50 font-mono tabular-nums">
                Stok: {menu.stock}
              </span>
            )}

            {/* In-cart indicator badge */}
            {cartQuantity > 0 && (
              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono tabular-nums font-bold bg-[#DEB887]/30 text-[#3B2616] border border-[#DEB887]/60">
                {cartQuantity} di keranjang
              </span>
            )}
          </div>
        </div>

        {/* Menu Title & Variants Indicator */}
        <div className="mb-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-sm font-bold text-[#2C1D11] tracking-tight leading-snug" title={menu.name}>
              {menu.name}
            </h3>
            {hasVariants && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/50 font-semibold">
                {activeVariants.length} varian
              </span>
            )}
          </div>
        </div>

        {menu.description && (
          <p className="text-[11px] text-[#6B4F35] line-clamp-2 mb-2 leading-relaxed">
            {menu.description}
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-[#DEB887]/30 mt-3 flex items-center justify-between gap-2">
        <div className="flex flex-col">
          {hasVariants && (
            <span className="text-[10px] text-[#6B4F35] font-semibold uppercase tracking-wider">
              Mulai dari
            </span>
          )}
          <span className="text-sm font-black font-mono tabular-nums text-[#8B5E34]">
            {formatRupiah(displayPrice)}
          </span>
        </div>

        {/* Action Button */}
        <button
          type="button"
          disabled={!canAdd}
          onClick={() => onAddToCart(menu)}
          title={
            isOutOfStock
              ? "Menu habis"
              : isMaxStockReached
              ? `Jumlah di keranjang sudah mencapai stok maksimal (${menu.stock})`
              : hasVariants
              ? `Pilih varian untuk ${menu.name}`
              : `Tambah ${menu.name} ke keranjang`
          }
          className={`py-1.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 interactive-btn active:scale-95 ${
            canAdd
              ? "bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] text-white shadow-xs cursor-pointer"
              : "bg-[#FAF6F0] text-[#9A7D60] border border-[#DEB887]/30 cursor-not-allowed select-none"
          }`}
          aria-label={`Tambah ${menu.name}`}
        >
          {hasVariants ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
              <span>{isOutOfStock ? "Habis" : isMaxStockReached ? "Maksimal" : "Pilih Varian"}</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              <span>{isOutOfStock ? "Habis" : isMaxStockReached ? "Maksimal" : "Tambah"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
});

export default MenuCard;
