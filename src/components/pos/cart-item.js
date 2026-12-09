"use client";

/**
 * File ini dibuat untuk: Menampilkan satu baris item pesanan di dalam keranjang POS lengkap dengan pengatur jumlah dan catatan pelanggan.
 * Hubungan modul: Dirender oleh CartPanel dan meneruskan mutasi jumlah/catatan/hapus kembali ke POSLayout.
 */

import { useState } from "react";
import { formatRupiah } from "@/lib/format";

/**
 * Komponen baris item keranjang dengan tombol +/- stok tervalidasi dan editor catatan maks 150 karakter.
 * @param {object} props Data item keranjang serta callback onUpdateQuantity, onUpdateNotes, onRemove.
 * @returns {JSX.Element} Kartu item di keranjang belanja.
 */
export default function CartItem({
  item,
  onUpdateQuantity,
  onUpdateNotes,
  onRemove,
}) {
  const { cartItemId, menu, variant, unitPrice, quantity, notes } = item;
  const isMaxStock = quantity >= menu.stock;
  const subtotal = Number(unitPrice) * quantity;

  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState(notes || "");
  const [noteError, setNoteError] = useState("");

  const handleSaveNotes = () => {
    if (draftNotes.length > 150) {
      setNoteError("Maksimal 150 karakter.");
      return;
    }
    setNoteError("");
    onUpdateNotes(cartItemId, draftNotes.trim());
    setIsEditingNotes(false);
  };

  const handleCancelNotes = () => {
    setDraftNotes(notes || "");
    setNoteError("");
    setIsEditingNotes(false);
  };

  return (
    <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 hover:border-[#DEB887] transition-all shadow-md text-[#2C1D11] animate-cart-item-in">
      {/* Item Header: Name, Variant & Remove */}
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-bold text-[#2C1D11] truncate" title={menu.name}>
            {menu.name}
          </h4>

          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {variant && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white text-[#8B5E34] border border-[#DEB887]/50">
                {variant.name}
              </span>
            )}
            <span className="text-[11px] font-mono tabular-nums text-[#6B4F35]">
              {formatRupiah(unitPrice)} / porsi
            </span>
          </div>
        </div>

        {/* Remove Button */}
        <button
          type="button"
          onClick={() => onRemove(cartItemId)}
          title={`Hapus ${menu.name} dari keranjang`}
          className="text-rose-500 hover:text-rose-600 p-1 -mr-1 transition-colors rounded-lg hover:bg-rose-50 cursor-pointer"
          aria-label={`Hapus ${menu.name}${variant ? ` (${variant.name})` : ""}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      {/* Item Notes Display / Editor */}
      <div className="my-2">
        {isEditingNotes ? (
          <div className="space-y-1.5 bg-white p-2.5 rounded-xl border border-[#DEB887]/50">
            <div className="flex items-center justify-between text-[10px] text-[#6B4F35] font-mono">
              <span>Catatan Item:</span>
              <span className={draftNotes.length >= 140 ? "text-amber-700 font-bold" : ""}>
                {draftNotes.length}/150
              </span>
            </div>
            <input
              type="text"
              maxLength={150}
              value={draftNotes}
              onChange={(e) => {
                const val = e.target.value;
                if (val.length <= 150) {
                  setDraftNotes(val);
                  setNoteError("");
                }
              }}
              placeholder="Contoh: sedikit gula, es batu pisah..."
              className="w-full px-2.5 py-1 text-xs rounded-lg bg-white border border-[#DEB887]/70 text-[#2C1D11] placeholder-[#9A7D60] focus:outline-none focus:ring-1 focus:ring-[#8B5E34] focus:border-[#8B5E34]"
              autoFocus
            />
            {noteError && <p className="text-[10px] text-rose-600 font-semibold">{noteError}</p>}
            <div className="flex justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={handleCancelNotes}
                className="px-2 py-0.5 rounded text-[10px] text-[#6B4F35] hover:text-[#2C1D11] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveNotes}
                className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#8B5E34] text-white hover:bg-[#6F4824] cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        ) : notes ? (
          <div
            onClick={() => setIsEditingNotes(true)}
            title="Klik untuk mengubah catatan"
            className="flex items-center justify-between gap-1 text-[11px] text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-lg cursor-pointer transition-all group"
          >
            <span className="truncate italic">
              &ldquo;{notes}&rdquo;
            </span>
            <span className="text-[10px] text-amber-700 group-hover:text-amber-900 shrink-0">
              ✎
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditingNotes(true)}
            className="text-[10px] text-[#8B5E34] hover:text-[#6F4824] flex items-center gap-1 transition-colors cursor-pointer font-medium"
          >
            <span>+ Catatan</span>
          </button>
        )}
      </div>

      {/* Quantity & Subtotal Row */}
      <div className="flex items-center justify-between pt-2 border-t border-[#DEB887]/30">
        {/* Quantity Controls */}
        <div className="inline-flex items-center gap-1.5 bg-white rounded-xl p-1 border border-[#DEB887]/50 shadow-xs">
          <button
            type="button"
            onClick={() => onUpdateQuantity(cartItemId, -1)}
            title="Kurangi 1"
            className="w-6 h-6 rounded-lg bg-[#FAF6F0] hover:bg-[#DEB887]/30 text-[#4A321F] flex items-center justify-center font-bold text-xs transition-colors active:scale-90 cursor-pointer shadow-2xs border border-[#DEB887]/50"
            aria-label="Kurangi kuantitas"
          >
            -
          </button>

          <span className="w-7 text-center font-mono tabular-nums font-bold text-[#2C1D11] text-xs">
            {quantity}
          </span>

          <button
            type="button"
            disabled={isMaxStock}
            onClick={() => onUpdateQuantity(cartItemId, 1)}
            title={isMaxStock ? `Stok maksimal (${menu.stock}) tercapai` : "Tambah 1"}
            className="w-6 h-6 rounded-lg bg-[#8B5E34] hover:bg-[#6F4824] disabled:bg-[#FAF6F0] disabled:text-[#9A7D60] text-white flex items-center justify-center font-bold text-xs transition-colors active:scale-90 disabled:cursor-not-allowed cursor-pointer shadow-2xs border border-[#8B5E34]/30"
            aria-label="Tambah kuantitas"
          >
            +
          </button>
        </div>

        {/* Subtotal */}
        <div className="text-right">
          <span className="text-[10px] text-[#6B4F35] block font-mono">Subtotal</span>
          <span className="font-mono tabular-nums font-bold text-[#8B5E34] text-xs">
            {formatRupiah(subtotal)}
          </span>
        </div>
      </div>

      {isMaxStock && (
        <p className="mt-1.5 text-[10px] text-amber-800 font-mono font-semibold">
          Batas stok tersedia ({menu.stock} item)
        </p>
      )}
    </div>
  );
}
