"use client";

/**
 * File ini dibuat untuk: Menampilkan panel utama keranjang pesanan POS (daftar CartItem, total item, total tagihan, dan tombol lanjut pembayaran).
 * Hubungan modul: Digunakan di sidebar kanan POSLayout (desktop) dan di dalam CartMobileDrawer (mobile).
 */

import CartItem from "./cart-item";
import { formatRupiah } from "@/lib/format";

/**
 * Komponen panel keranjang pesanan POS dengan animasi pulse badge saat item ditambahkan.
 * @param {object} props Array item keranjang, total harga, callback aksi keranjang, serta flag isMobile.
 * @returns {JSX.Element} Panel keranjang kasir.
 */
export default function CartPanel({
  cart,
  totalItems,
  totalAmount,
  cartPulseKey = 0,
  onUpdateQuantity,
  onUpdateNotes,
  onRemove,
  onClearCart,
  onProceedToCheckout,
  onClose,
  isMobile = false,
}) {
  const isEmpty = cart.length === 0;

  return (
    <div className="flex flex-col h-full bg-transparent text-[#2C1D11]">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-[#DEB887]/30 flex items-center justify-between shrink-0 bg-[#FAF6F0]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div
            key={`cart-icon-${cartPulseKey}`}
            className={`w-8 h-8 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center text-[#8B5E34] ${
              cartPulseKey > 0 ? "animate-cart-pulse" : ""
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#2C1D11] tracking-tight">Keranjang Pesanan</h3>
              <span
                key={`${totalItems}-${cartPulseKey}`}
                className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF6F0] text-[#8B5E34] border border-[#DEB887]/50 font-mono tabular-nums transition-all animate-badge-pop inline-block"
              >
                {totalItems} item
              </span>
            </div>
            <p className="text-[10px] text-[#6B4F35]">Daftar menu &amp; varian pilihan</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isEmpty && (
            <button
              type="button"
              onClick={onClearCart}
              title="Kosongkan seluruh keranjang"
              className="text-[11px] text-rose-600 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer font-medium"
            >
              Kosongkan
            </button>
          )}

          {isMobile && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white text-[#6B4F35] hover:text-[#2C1D11] border border-[#DEB887]/50 cursor-pointer shadow-2xs"
              aria-label="Tutup keranjang"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 min-h-[160px]">
        {isEmpty ? (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 rounded-2xl border border-dashed border-[#DEB887]/50 bg-[#FAF6F0]/40">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/50 text-[#8B5E34] flex items-center justify-center mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <p className="text-xs font-bold text-[#2C1D11] mb-1">Keranjang Masih Kosong</p>
            <p className="text-[11px] text-[#6B4F35] max-w-[200px] leading-relaxed">
              Pilih menu dari katalog untuk menambahkan pesanan pelanggan.
            </p>
          </div>
        ) : (
          cart.map((item) => (
            <CartItem
              key={item.cartItemId}
              item={item}
              onUpdateQuantity={onUpdateQuantity}
              onUpdateNotes={onUpdateNotes}
              onRemove={onRemove}
            />
          ))
        )}
      </div>

      {/* Cart Summary Footer */}
      <div className="p-4 sm:p-5 border-t border-[#DEB887]/30 bg-white/90 backdrop-blur-sm shrink-0 space-y-3.5 shadow-lg">
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[#6B4F35]">
            <span>Total Item</span>
            <span className="font-mono tabular-nums font-semibold text-[#2C1D11]">{totalItems} porsi</span>
          </div>

          <div className="flex items-center justify-between text-[#2C1D11]">
            <span className="font-bold">Total Pembayaran</span>
            <span className="font-mono tabular-nums font-black text-lg text-[#8B5E34] tracking-tight transition-all">
              {formatRupiah(totalAmount)}
            </span>
          </div>
        </div>

        {/* Checkout Button */}
        <button
          type="button"
          disabled={isEmpty}
          onClick={onProceedToCheckout}
          className={`w-full py-3 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 active:scale-95 ${
            !isEmpty
              ? "bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] text-white shadow-md shadow-[#2C1D11]/10 cursor-pointer font-black uppercase tracking-wider"
              : "bg-[#FAF6F0] text-[#9A7D60] border border-[#DEB887]/30 cursor-not-allowed select-none"
          }`}
          aria-label="Lanjut ke Pembayaran"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span>Lanjut ke Pembayaran</span>
        </button>
      </div>
    </div>
  );
}
