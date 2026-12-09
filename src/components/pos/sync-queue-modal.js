"use client";

/**
 * File ini dibuat untuk: Menampilkan dialog antrean transaksi lokal IndexedDB dan status sinkronisasi ke cloud (khusus saat ENABLE_OFFLINE_SYNC aktif).
 * Hubungan modul: Dibuka dari banner POSLayout dan membaca data dari db.js (getAllQueueTransactions, retryQueueTransaction).
 */

import { useState, useEffect } from "react";
import { getAllQueueTransactions, getStoragePersistenceStatus, retryQueueTransaction } from "@/lib/offline/db";
import { formatRupiah, formatJakartaDateTime } from "@/lib/format";
import Modal from "@/components/ui/modal";

/**
 * Komponen modal inspeksi antrean sinkronisasi lokal dengan filter status dan tombol coba ulang (retry) manual.
 * @param {object} props Status koneksi, ringkasan antrean, identitas kasir, dan callback sinkronisasi.
 * @returns {JSX.Element|null} Portal modal antrean sinkronisasi.
 */
export default function SyncQueueModal({
  isOpen,
  onClose,
  isOnline,
  isNetworkConnected,
  isCloudReachable,
  isSyncing,
  queueSummary,
  onTriggerSync,
  currentUserId,
}) {
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState("all"); // 'all' | 'pending_sync' | 'conflict' | 'synced'
  const [isLoading, setIsLoading] = useState(false);
  const [isStoragePersisted, setIsStoragePersisted] = useState(null);

  useEffect(() => {
    let isMounted = true;

    if (isOpen) {
      Promise.resolve().then(() => {
        if (isMounted) setIsLoading(true);
      });
      // Muat antrean hanya milik kasir aktif (Identity Binding)
      getAllQueueTransactions(currentUserId)
        .then((list) => {
          if (isMounted) {
            setTransactions(list || []);
            setIsLoading(false);
          }
        })
        .catch(() => {
          if (isMounted) setIsLoading(false);
        });

      // Periksa status persistensi storage
      getStoragePersistenceStatus().then((status) => {
        if (isMounted) setIsStoragePersisted(status);
      });
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen, isSyncing, currentUserId]);

  if (!isOpen) return null;

  const filteredList = transactions.filter((t) => {
    if (filter === "all") return true;
    if (filter === "pending" || filter === "pending_sync") {
      return (
        t.sync_status === "pending" ||
        t.sync_status === "pending_sync" ||
        t.sync_status === "processing" ||
        t.sync_status === "syncing"
      );
    }
    return t.sync_status === filter;
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      backdropClassName="bg-[#2C1D11]/45 backdrop-blur-md"
      ariaLabelledBy="sync-queue-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#DEB887] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-[#2C1D11] animate-modal-card"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#DEB887]/30 bg-[#FAF6F0]/80 backdrop-blur-sm flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center text-[#8B5E34]">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <div>
              <h3 id="sync-queue-modal-title" className="text-sm font-bold text-[#2C1D11] tracking-tight">
                Antrean &amp; Sinkronisasi POS
              </h3>
              <p className="text-xs text-[#6B4F35] font-mono">
                Status Koneksi:{" "}
                <span
                  className={
                    isOnline
                      ? "text-[#8B5E34] font-bold"
                      : isNetworkConnected && !isCloudReachable
                      ? "text-amber-700 font-bold"
                      : "text-rose-600 font-bold"
                  }
                >
                  {isOnline
                    ? "Online (Terhubung Cloud)"
                    : isNetworkConnected && !isCloudReachable
                    ? "Wi-Fi Terhubung (Cloud Belum Terjangkau)"
                    : "Offline (Penyimpanan Lokal)"}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/50 transition-colors cursor-pointer shadow-sm"
            aria-label="Tutup antrean"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Ringkasan Status & Tombol Aksi */}
        <div className="p-4 bg-[#FAF6F0]/50 backdrop-blur-sm border-b border-[#DEB887]/30 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900">
              Menunggu: <span className="font-bold font-mono text-amber-950">{queueSummary.pending}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 text-[#6B4F35]">
              Tersinkron: <span className="font-bold font-mono text-[#8B5E34]">{queueSummary.synced}</span>
            </div>
            {queueSummary.conflict > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900">
                Konflik: <span className="font-bold font-mono text-rose-950">{queueSummary.conflict}</span>
              </div>
            )}
            {queueSummary.failed > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900">
                Gagal: <span className="font-bold font-mono text-rose-950">{queueSummary.failed}</span>
              </div>
            )}
            {isStoragePersisted !== null && (
              <div
                className={`px-2.5 py-1 rounded-xl text-[10px] font-mono border ${
                  isStoragePersisted
                    ? "bg-[#DEB887]/35 border-[#DEB887] text-[#3B2616]"
                    : "bg-[#FAF6F0] border-[#DEB887]/30 text-[#9A7D60]"
                }`}
                title="Status penyimpanan IndexedDB di peramban"
              >
                Penyimpanan: {isStoragePersisted ? "Persisten" : "Standar"}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onTriggerSync}
            disabled={!isOnline || isSyncing}
            className={`py-2 px-3.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md ${
              !isOnline || isSyncing
                ? "bg-[#FAF6F0] text-[#9A7D60] border border-[#DEB887]/30 cursor-not-allowed"
                : "bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] text-white font-black cursor-pointer active:scale-95"
            }`}
          >
            {isSyncing ? (
              <>
                <svg className="animate-spin h-3.5 w-3.5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Menyinkronkan...</span>
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Sinkronkan Sekarang</span>
              </>
            )}
          </button>
        </div>

        {/* Tab Filter */}
        <div className="px-5 pt-3 pb-2 flex gap-1.5 border-b border-[#DEB887]/30 shrink-0 text-xs overflow-x-auto bg-[#FAF6F0]/40">
          {[
            { id: "all", label: `Semua (${transactions.length})` },
            { id: "pending_sync", label: `Menunggu (${queueSummary.pending})` },
            { id: "conflict", label: `Konflik (${queueSummary.conflict})` },
            ...(queueSummary.failed > 0 ? [{ id: "failed", label: `Gagal (${queueSummary.failed})` }] : []),
            { id: "synced", label: `Tersinkron (${queueSummary.synced})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id
                  ? "bg-[#8B5E34] text-white font-black shadow-sm"
                  : "text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List Transaksi */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {isLoading ? (
            <div className="p-8 text-center text-xs text-[#6B4F35]">
              <div className="w-6 h-6 border-2 border-[#8B5E34] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Memuat data antrean lokal...
            </div>
          ) : filteredList.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B4F35] rounded-2xl border border-dashed border-[#DEB887]/40 bg-[#FAF6F0]/30">
              Tidak ada transaksi pada kategori ini.
            </div>
          ) : (
            filteredList.map((tx) => (
              <div
                key={tx.transaction_id}
                className="p-4 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 space-y-2.5 text-xs shadow-sm hover:border-[#DEB887] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#2C1D11] font-mono">{tx.transaction_code}</span>
                    <span className="text-[11px] text-[#6B4F35] font-mono">
                      {formatJakartaDateTime(tx.transaction_time)}
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                      tx.sync_status === "synced"
                        ? "bg-[#DEB887]/35 text-[#3B2616] border border-[#DEB887]"
                        : tx.sync_status === "conflict"
                        ? "bg-rose-100 text-rose-800 border border-rose-300"
                        : tx.sync_status === "failed"
                        ? "bg-rose-100 text-rose-800 border border-rose-300"
                        : tx.sync_status === "syncing" || tx.sync_status === "processing"
                        ? "bg-teal-100 text-teal-800 border border-teal-300 animate-pulse"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                    }`}
                  >
                    {tx.sync_status === "synced"
                      ? "TERSINKRONISASI"
                      : tx.sync_status === "conflict"
                      ? "KONFLIK"
                      : tx.sync_status === "failed"
                      ? "GAGAL RETRY"
                      : tx.sync_status === "syncing" || tx.sync_status === "processing"
                      ? "MENYINKRONKAN..."
                      : "BELUM TERSINKRONISASI"}
                  </span>
                </div>

                {/* Rincian Menu */}
                <div className="text-xs text-[#2C1D11] pl-2 border-l-2 border-[#DEB887] space-y-1">
                  {tx.items_snapshot?.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {item.menu_name_snapshot} <span className="text-[#8B5E34] font-bold font-mono">x{item.quantity}</span>
                      </span>
                      <span className="font-mono text-[#6B4F35]">
                        {formatRupiah(Number(item.unit_price) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Footer Transaksi */}
                <div className="flex items-center justify-between pt-1.5 border-t border-[#DEB887]/20 text-xs">
                  <span className="text-[#6B4F35] font-mono">
                    Kasir: {tx.cashier_name || "Kasir"}
                  </span>
                  <span className="font-bold text-[#8B5E34] font-mono">
                    Total: {formatRupiah(tx.total_amount)}
                  </span>
                </div>

                {/* Pesan Kesalahan / Konflik & Tombol Aksi Manual */}
                {tx.last_error && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-900">Keterangan:</span>
                      {tx.sync_status === "failed" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await retryQueueTransaction(tx.transaction_id);
                            const updatedList = await getAllQueueTransactions(currentUserId);
                            setTransactions(updatedList || []);
                            if (onTriggerSync && isOnline) {
                              onTriggerSync();
                            }
                          }}
                          className="py-0.5 px-2 rounded-lg bg-[#DEB887]/35 hover:bg-[#DEB887]/50 text-[#3B2616] border border-[#DEB887] text-xs font-bold cursor-pointer transition-colors"
                        >
                          Coba Lagi (Retry)
                        </button>
                      )}
                    </div>
                    <p className="leading-relaxed font-mono">{tx.last_error}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#DEB887]/30 bg-[#FAF6F0]/80 flex items-center justify-between shrink-0 text-xs">
          <span className="text-xs text-[#6B4F35] font-mono">
            Sinkronisasi Terakhir:{" "}
            {queueSummary.lastSync ? formatJakartaDateTime(queueSummary.lastSync) : "Belum pernah"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-4 rounded-xl bg-white hover:bg-[#DEB887]/20 text-[#4A321F] font-semibold text-xs border border-[#DEB887] transition-colors cursor-pointer shadow-sm active:scale-95"
          >
            Tutup
          </button>
        </div>
      </div>
    </Modal>
  );
}
