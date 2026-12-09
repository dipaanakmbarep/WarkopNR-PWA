"use client";

/**
 * File ini dibuat untuk: Menampilkan modal selebrasi transaksi berhasil sekaligus pratinjau struk thermal 58mm/80mm siap cetak.
 * Hubungan modul: Dibuka oleh POSLayout setelah CheckoutModal sukses memproses transaksi, menggunakan StatusAnimatedIcon dan Modal.
 */

import { formatRupiah, formatJakartaDateTime } from "@/lib/format";
import Modal from "@/components/ui/modal";
import { StatusAnimatedIcon } from "@/components/ui/status-feedback-modal";

/**
 * Komponen struk digital & cetak thermal dengan header animasi checkmark sukses, ringkasan kode/kembalian, dan rincian item.
 * @param {{ transaction: object, cashierName: string, onNewTransaction: Function }} props Data transaksi selesai dan handler reset transaksi baru.
 * @returns {JSX.Element|null} Portal dialog struk transaksi.
 */
export default function ReceiptModal({
  transaction,
  cashierName,
  onNewTransaction,
}) {
  if (!transaction) return null;

  const {
    transactionCode,
    transactionTime,
    items,
    totalAmount,
    paymentMethod,
    cashReceived,
    change,
  } = transaction;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={!!transaction}
      onClose={onNewTransaction}
      backdropClassName="bg-[#2C1D11]/45 backdrop-blur-md"
      ariaLabelledBy="receipt-modal-title"
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#DEB887] border-t-4 border-t-[#8B5E34] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-[#2C1D11] animate-modal-card"
      >
        {/* Modal Top Celebration Header (Non-printable) */}
        <div className="px-5 pt-5 pb-4 border-b border-[#DEB887]/30 bg-gradient-to-b from-[#FAF6F0] to-white/90 backdrop-blur-sm no-print">
          <div className="flex items-start justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#6B4F35] uppercase tracking-wider">
              <span
                className={`w-2 h-2 rounded-full ${
                  transaction.isOffline ? "bg-amber-500" : "bg-emerald-600 animate-pulse"
                }`}
              />
              Struk Digital
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono tabular-nums font-bold border ${
                transaction.isOffline
                  ? "bg-amber-100 text-amber-800 border-amber-300"
                  : transaction.isSynced
                  ? "bg-teal-100 text-teal-800 border-teal-300"
                  : "bg-[#DEB887]/30 text-[#3B2616] border-[#DEB887]"
              }`}
            >
              {transaction.isOffline
                ? "BELUM TERSINKRONISASI"
                : transaction.isSynced
                ? "TERSINKRONISASI"
                : "LUNAS"}
            </span>
          </div>

          <div className="flex flex-col items-center text-center">
            <StatusAnimatedIcon type="success" size="sm" />
            <h3
              id="receipt-modal-title"
              className="mt-2.5 text-sm font-extrabold text-[#2C1D11] tracking-tight"
            >
              {transaction.isOffline ? "Transaksi Lokal (Offline)" : "Transaksi Berhasil"}
            </h3>

            {/* Highlight Pill: Kode Transaksi & Kembalian / QRIS */}
            <div className="mt-2 w-full rounded-xl bg-[#FAF6F0] border border-[#DEB887]/60 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="font-mono font-bold text-[#3B2616] truncate">
                {transactionCode}
              </span>
              <span className="font-mono font-extrabold text-[#8B5E34] shrink-0">
                {paymentMethod === "tunai"
                  ? `Kembalian: ${formatRupiah(change)}`
                  : "QRIS Terverifikasi"}
              </span>
            </div>
          </div>
        </div>

        {/* Printable Thermal Receipt Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-white text-neutral-900 font-mono tabular-nums text-xs select-text">
          <div id="receipt-print-area" className="w-full">
            {/* Header Brand */}
            <div className="text-center pb-3 border-b-2 border-dashed border-neutral-400 mb-3">
              <h2 className="text-base font-black tracking-tight text-neutral-900">
                WARKOP NR
              </h2>
              <p className="text-[11px] text-neutral-600">Point of Sale System</p>
              {transaction.isOffline && (
                <div className="mt-1 px-2 py-0.5 inline-block bg-neutral-200 text-neutral-800 text-[10px] font-bold rounded">
                  * BELUM TERSINKRONISASI *
                </div>
              )}
              {transaction.isSynced && (
                <div className="mt-1 px-2 py-0.5 inline-block bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded">
                  * TERSINKRONISASI *
                </div>
              )}
              <p className="text-[10px] text-neutral-500 mt-0.5">
                Jl. Operasional Warkop NR • Internal POS
              </p>
            </div>

            {/* Meta Info */}
            <div className="space-y-1 text-[11px] pb-3 border-b border-dashed border-neutral-300 mb-3">
              <div className="flex justify-between">
                <span className="text-neutral-500">No. Transaksi</span>
                <span className="font-bold text-neutral-900">{transactionCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Waktu (WIB)</span>
                <span>{formatJakartaDateTime(transactionTime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Kasir</span>
                <span className="font-semibold">{cashierName || "Kasir"}</span>
              </div>
            </div>

            {/* Items List */}
            <div className="pb-3 border-b border-dashed border-neutral-300 mb-3">
              <div className="text-[10px] font-bold text-neutral-500 uppercase pb-1 flex justify-between">
                <span>Menu</span>
                <span>Subtotal</span>
              </div>
              <div className="space-y-2 mt-1">
                {items.map((item, idx) => (
                  <div key={idx}>
                    <div className="font-bold text-neutral-900">
                      {item.menu_name_snapshot}
                      {item.variant_name_snapshot && (
                        <span className="font-medium text-[10px] text-neutral-700 ml-1">
                          ({item.variant_name_snapshot})
                        </span>
                      )}
                    </div>
                    {item.notes && (
                      <div className="text-[10px] text-neutral-500 italic">
                        Catatan: {item.notes}
                      </div>
                    )}
                    <div className="flex justify-between text-[11px] text-neutral-600">
                      <span>{item.quantity} x {formatRupiah(item.unit_price)}</span>
                      <span>{formatRupiah(item.subtotal || Number(item.unit_price) * item.quantity)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Summary */}
            <div className="space-y-1 text-[11px] pb-3 border-b-2 border-dashed border-neutral-400 mb-3">
              <div className="flex justify-between text-xs font-bold text-neutral-900 pt-1">
                <span>TOTAL</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Metode Bayar</span>
                <span className="uppercase font-semibold">{paymentMethod === "qris" ? "QRIS" : "Tunai"}</span>
              </div>

              {paymentMethod === "tunai" && (
                <>
                  <div className="flex justify-between text-[11px] text-neutral-600">
                    <span>Uang Diterima</span>
                    <span className="font-semibold text-neutral-900">{formatRupiah(cashReceived)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-neutral-900">
                    <span>Kembalian</span>
                    <span>{formatRupiah(change)}</span>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="text-center text-[10px] text-neutral-500 pt-1">
              <p className="font-semibold text-neutral-800">Terima Kasih</p>
              <p>Selamat menikmati hidangan Warkop NR!</p>
            </div>
          </div>
        </div>

        {/* Modal Actions Footer (Non-printable) */}
        <div className="p-4 border-t border-[#DEB887]/30 bg-[#FAF6F0]/80 backdrop-blur-sm flex items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] text-white font-black text-xs transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>Cetak Struk</span>
          </button>

          <button
            type="button"
            onClick={onNewTransaction}
            className="py-2.5 px-4 rounded-xl bg-white hover:bg-[#DEB887]/20 text-[#4A321F] font-semibold text-xs border border-[#DEB887] transition-all cursor-pointer shadow-sm"
          >
            Transaksi Baru
          </button>
        </div>
      </div>
    </Modal>
  );
}
