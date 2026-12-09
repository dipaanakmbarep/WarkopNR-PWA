"use client";

/**
 * File ini dibuat untuk: Menyediakan tombol mengambang dan bottom-sheet drawer keranjang POS khusus tampilan mobile/tablet.
 * Hubungan modul: Dirender oleh POSLayout dan membungkus CartPanel untuk layar di bawah breakpoint lg.
 */

import CartPanel from "./cart-panel";
import { formatRupiah } from "@/lib/format";

/**
 * Komponen tombol ringkasan keranjang mobile serta bottom-sheet drawer geser dari bawah.
 * @param {object} props Status drawer, ringkasan totalItem/totalAmount, cartPulseKey animasi, dan handler keranjang.
 * @returns {JSX.Element} FAB keranjang beserta modal sheet mobile.
 */
export default function CartMobileDrawer({
  isOpen,
  onOpen,
  onClose,
  cart,
  totalItems,
  totalAmount,
  cartPulseKey = 0,
  onUpdateQuantity,
  onUpdateNotes,
  onRemove,
  onClearCart,
  onProceedToCheckout,
}) {
  return (
    <>
      {/* Floating Mobile Trigger Button (Above Bottom Nav) */}
      <div className="lg:hidden fixed bottom-20 right-4 left-4 z-30 max-w-md mx-auto pointer-events-none">
        <button
          key={`mobile-cart-fab-${cartPulseKey}`}
          type="button"
          onClick={onOpen}
          className={`w-full pointer-events-auto py-3 px-4 rounded-2xl bg-[#8B5E34] hover:bg-[#6F4824] text-white font-extrabold text-xs shadow-xl shadow-[#2C1D11]/20 flex items-center justify-between border border-[#DEB887]/50 active:scale-98 transition-all cursor-pointer ${
            cartPulseKey > 0 ? "animate-cart-pulse" : ""
          }`}
          aria-label="Buka keranjang pesanan"
        >
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white font-black">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              {totalItems > 0 && (
                <span
                  key={totalItems}
                  className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 bg-rose-600 text-white font-mono text-[10px] font-black rounded-full border border-rose-300 animate-badge-pop"
                >
                  {totalItems}
                </span>
              )}
            </div>
            <div className="text-left">
              <span className="block font-bold text-xs text-white">Keranjang Pesanan</span>
              <span className="block text-[10px] text-white/80 font-medium">
                {totalItems > 0 ? `${totalItems} porsi dipilih` : "Ketuk untuk melihat"}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-white/80 block uppercase tracking-wider font-semibold">Total</span>
            <span className="text-sm font-black font-mono tabular-nums text-white">
              {formatRupiah(totalAmount)}
            </span>
          </div>
        </button>
      </div>

      {/* Modal / Bottom Sheet Drawer */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-[#2C1D11]/45 backdrop-blur-md animate-in fade-in duration-200">
          {/* Backdrop dismiss */}
          <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

          {/* Drawer Sheet */}
          <div className="relative z-10 w-full max-w-lg mx-auto bg-white/95 backdrop-blur-2xl border-t border-[#DEB887] rounded-t-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-cart-drawer-up text-[#2C1D11]">
            {/* Grab handle indicator */}
            <div className="w-12 h-1.5 rounded-full bg-[#DEB887]/60 mx-auto mt-3 mb-1" />

            <div className="flex-1 overflow-hidden">
              <CartPanel
                cart={cart}
                totalItems={totalItems}
                totalAmount={totalAmount}
                cartPulseKey={cartPulseKey}
                onUpdateQuantity={onUpdateQuantity}
                onUpdateNotes={onUpdateNotes}
                onRemove={onRemove}
                onClearCart={onClearCart}
                onProceedToCheckout={onProceedToCheckout}
                onClose={onClose}
                isMobile={true}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
