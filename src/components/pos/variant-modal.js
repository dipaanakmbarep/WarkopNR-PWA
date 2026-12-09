"use client";

/**
 * File ini dibuat untuk: Menyediakan dialog pemilihan varian rasa/suhu, kuantitas, dan catatan khusus sebelum menu masuk ke keranjang POS.
 * Hubungan modul: Dibuka oleh POSLayout saat kasir menekan menu yang memiliki varian aktif.
 */

import { useState } from "react";
import { formatRupiah } from "@/lib/format";
import Modal from "@/components/ui/modal";

/**
 * Komponen isi dialog varian yang mengelola pilihan varian aktif, validasi stok tersisa, dan jumlah pesanan.
 * @param {{ menu: object, onClose: Function, onAddToCart: Function, cartQuantity?: number }} props Data menu, handler tutup, dan tambah keranjang.
 * @returns {JSX.Element} Konten modal pemilihan varian.
 */
function VariantModalContent({
  menu,
  onClose,
  onAddToCart,
  cartQuantity = 0,
}) {
  const activeVariants = (menu?.menu_variants || []).filter((v) => v.is_active);
  const [selectedVariantId, setSelectedVariantId] = useState(
    activeVariants[0]?.id || null
  );
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ||
    activeVariants[0] ||
    null;

  const availableStock = Math.max(0, menu.stock - cartQuantity);
  const isOutOfStock = availableStock <= 0;
  const unitPrice = selectedVariant ? Number(selectedVariant.price) : Number(menu.price);
  const subtotal = unitPrice * quantity;

  const handleNotesChange = (e) => {
    const val = e.target.value;
    if (val.length > 150) {
      setErrorMsg("Catatan maksimal 150 karakter.");
      return;
    }
    setErrorMsg("");
    setNotes(val);
  };

  const handleQuantityDelta = (delta) => {
    const next = quantity + delta;
    if (next < 1) return;
    if (next > availableStock) {
      setErrorMsg(`Maksimal sisa stok tersedia adalah ${availableStock}.`);
      return;
    }
    setErrorMsg("");
    setQuantity(next);
  };

  const handleConfirm = () => {
    if (activeVariants.length > 0 && !selectedVariant) {
      setErrorMsg("Silakan pilih salah satu varian terlebih dahulu.");
      return;
    }
    if (quantity < 1) {
      setErrorMsg("Kuantitas minimal 1.");
      return;
    }
    if (quantity > availableStock) {
      setErrorMsg(`Kuantitas melebihi sisa stok tersedia (${availableStock}).`);
      return;
    }
    if (notes.length > 150) {
      setErrorMsg("Catatan maksimal 150 karakter.");
      return;
    }

    onAddToCart({
      menu,
      variant: selectedVariant,
      quantity,
      notes: notes.trim(),
    });

    onClose();
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      ariaLabelledBy="variant-modal-title"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#DEB887] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-modal-card text-[#2C1D11]"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#DEB887]/30 bg-[#FAF6F0]/80 backdrop-blur-sm flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center text-[#8B5E34]">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#8B5E34] uppercase tracking-wider mb-0.5">
                Pilih Varian Menu
              </div>
              <h3 id="variant-modal-title" className="text-base font-bold text-[#2C1D11] tracking-tight">
                {menu.name}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-mono text-[#8B5E34] font-semibold">
                  Mulai {formatRupiah(menu.price)}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF6F0] text-[#8B5E34] border border-[#DEB887]/50 font-mono">
                  Sisa Stok: {availableStock}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white text-[#6B4F35] hover:text-[#2C1D11] border border-[#DEB887]/50 transition-all hover:bg-[#DEB887]/20 cursor-pointer shadow-sm"
            aria-label="Tutup modal"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {menu.description && (
            <p className="text-xs text-[#6B4F35] leading-relaxed bg-[#FAF6F0] p-3 rounded-xl border border-[#DEB887]/40">
              {menu.description}
            </p>
          )}

          {/* Variant Selection Group */}
          <div>
            <label className="block text-xs font-bold text-[#2C1D11] uppercase tracking-wider mb-2">
              Pilih Varian <span className="text-rose-600">*</span>
            </label>

            {activeVariants.length === 0 ? (
              <p className="text-xs text-amber-800">Menu ini tidak memiliki pilihan varian aktif.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Pilihan varian menu">
                {activeVariants.map((v) => {
                  const isSelected = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setErrorMsg("");
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? "bg-[#DEB887]/35 border-2 border-[#8B5E34] text-[#2C1D11] shadow-xs"
                          : "bg-[#FAF6F0] border border-[#DEB887]/40 text-[#6B4F35] hover:bg-[#DEB887]/15 hover:border-[#DEB887]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-bold text-xs tracking-tight text-[#2C1D11]">{v.name}</span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-[#8B5E34] text-white flex items-center justify-center text-[10px] font-black">
                            ✓
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono font-bold text-[#8B5E34]">
                        {formatRupiah(v.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notes Input (Max 150 Chars) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="variant-notes-input" className="text-xs font-bold text-[#2C1D11] uppercase tracking-wider">
                Catatan Item <span className="text-[10px] font-normal text-[#9A7D60] lowercase">(opsional)</span>
              </label>
              <span className={`text-[10px] font-mono ${notes.length >= 140 ? "text-amber-700 font-bold" : "text-[#9A7D60]"}`}>
                {notes.length}/150
              </span>
            </div>
            <textarea
              id="variant-notes-input"
              rows={2}
              maxLength={150}
              value={notes}
              onChange={handleNotesChange}
              placeholder="Contoh: sedikit gula, es batu pisah, pedas sedang..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] placeholder-[#9A7D60] text-xs focus:outline-none focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34] transition-all resize-none"
            />
          </div>

          {/* Quantity Controls */}
          <div className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/40 flex items-center justify-between">
            <span className="text-xs font-bold text-[#2C1D11]">Jumlah Pesanan</span>
            <div className="inline-flex items-center gap-2 bg-white rounded-xl p-1 border border-[#DEB887]/50 shadow-sm">
              <button
                type="button"
                onClick={() => handleQuantityDelta(-1)}
                disabled={quantity <= 1}
                className="w-8 h-8 rounded-lg bg-[#FAF6F0] hover:bg-[#DEB887]/30 disabled:opacity-30 disabled:cursor-not-allowed text-[#4A321F] flex items-center justify-center font-bold text-sm transition-colors active:scale-90 cursor-pointer border border-[#DEB887]/50"
                aria-label="Kurangi 1"
              >
                -
              </button>

              <span className="w-8 text-center font-mono font-bold text-[#2C1D11] text-sm">
                {quantity}
              </span>

              <button
                type="button"
                onClick={() => handleQuantityDelta(1)}
                disabled={quantity >= availableStock}
                className="w-8 h-8 rounded-lg bg-[#8B5E34] hover:bg-[#6F4824] disabled:opacity-30 disabled:cursor-not-allowed text-white font-black flex items-center justify-center text-sm transition-colors active:scale-90 cursor-pointer shadow-sm"
                aria-label="Tambah 1"
              >
                +
              </button>
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-rose-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-[#DEB887]/30 bg-[#FAF6F0]/80 backdrop-blur-sm shrink-0 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] text-[#6B4F35] block">Total Item</span>
            <span className="text-base font-black font-mono text-[#8B5E34]">
              {formatRupiah(subtotal)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#4A321F] hover:bg-[#DEB887]/20 border border-[#DEB887] transition-all cursor-pointer bg-white"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleConfirm}
              className="px-4 py-2 rounded-xl text-xs font-black bg-[#8B5E34] hover:bg-[#6F4824] disabled:bg-[#FAF6F0] disabled:text-[#9A7D60] disabled:cursor-not-allowed text-white shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              <span>Tambah ke Keranjang</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Komponen wrapper VariantModal untuk menjaga reset state otomatis lewat key={menu.id}.
 * @param {{ isOpen: boolean, onClose: Function, menu: object|null, onAddToCart: Function, cartQuantity?: number }} props Properti kontrol modal varian.
 * @returns {JSX.Element|null} VariantModalContent jika terbuka atau null saat tertutup.
 */
export default function VariantModal({
  isOpen,
  onClose,
  menu,
  onAddToCart,
  cartQuantity = 0,
}) {
  if (!isOpen || !menu) return null;

  return (
    <VariantModalContent
      key={menu.id}
      menu={menu}
      onClose={onClose}
      onAddToCart={onAddToCart}
      cartQuantity={cartQuantity}
    />
  );
}
