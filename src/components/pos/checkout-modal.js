"use client";

/**
 * File ini dibuat untuk: Mengelola dialog pembayaran checkout POS (Tunai hitung kembalian otomatis & QRIS wajib upload bukti transfer).
 * Hubungan modul: Dibuka oleh POSLayout, memanggil Server Action processCheckoutAction, mengunggah bukti QRIS ke Supabase Storage, dan memakai StatusFeedbackModal.
 */

import { useState, useEffect } from "react";
import { formatRupiah } from "@/lib/format";
import { processCheckoutAction } from "@/app/actions/checkout";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { saveOfflineTransaction } from "@/lib/offline/db";
import { ENABLE_OFFLINE_SYNC } from "@/lib/config/features";
import Modal from "@/components/ui/modal";
import StatusFeedbackModal from "@/components/ui/status-feedback-modal";

/**
 * Modal penyelesaian pembayaran POS untuk metode Tunai maupun QRIS dengan pengaman idempotency dan feedback error animasi.
 * @param {object} props Sesi checkout aktif, handler pembaruan/reset sesi, info operator, status online, dan callback sukses.
 * @returns {JSX.Element|null} Portal modal checkout pembayaran.
 */
export default function CheckoutModal({
  isOpen,
  onClose,
  session,
  onUpdateSession,
  onResetSession,
  userId,
  cashierName,
  isOnline = true,
  onCheckoutSuccess,
}) {
  const [qrisFile, setQrisFile] = useState(null);
  const [qrisPreview, setQrisPreview] = useState(null);
  const [feedbackError, setFeedbackError] = useState(null);

  // Memory Management: Revoke ObjectURL saat unmount atau saat qrisPreview berganti
  useEffect(() => {
    return () => {
      if (qrisPreview) {
        URL.revokeObjectURL(qrisPreview);
      }
    };
  }, [qrisPreview]);

  if (!isOpen || !session) return null;

  const {
    transactionId,
    transactionCode,
    transactionTime,
    status,
    errorMessage,
    paymentMethod,
    cashReceived,
    snapshotItems,
    totalAmount,
    qrisImagePath,
  } = session;

  const isProcessing = status === "submitting";
  const isInDoubt = status === "in_doubt";
  const change = Math.max(0, (cashReceived || 0) - totalAmount);
  const isCashInsufficient = paymentMethod === "tunai" && (cashReceived || 0) < totalAmount;
  const isQrisMissingProof = paymentMethod === "qris" && !qrisImagePath && !qrisFile;
  const isSubmitDisabled =
    isProcessing ||
    isCashInsufficient ||
    (!ENABLE_OFFLINE_SYNC && !isOnline) ||
    (paymentMethod === "qris" && (!isOnline || isQrisMissingProof)) ||
    !snapshotItems ||
    snapshotItems.length === 0;

  // Handle Quick Cash Buttons
  const handleQuickCash = (amount) => {
    onUpdateSession({
      cashReceived: amount,
      errorMessage: null,
    });
  };

  // Safe Modal Close with ObjectURL Revocation
  const handleModalClose = () => {
    if (qrisPreview) {
      URL.revokeObjectURL(qrisPreview);
      setQrisPreview(null);
    }
    setQrisFile(null);
    setFeedbackError(null);
    onClose();
  };

  // Handle QRIS File Selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      if (qrisPreview) {
        URL.revokeObjectURL(qrisPreview);
      }
      setQrisFile(null);
      setQrisPreview(null);
      return;
    }

    // Validasi tipe file
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      onUpdateSession({ errorMessage: "Format file harus berupa gambar JPG, PNG, atau WEBP." });
      return;
    }

    // Validasi ukuran file (maksimal 3MB)
    if (file.size > 3 * 1024 * 1024) {
      onUpdateSession({ errorMessage: "Ukuran file bukti QRIS maksimal 3 MB." });
      return;
    }

    if (qrisPreview) {
      URL.revokeObjectURL(qrisPreview);
    }
    setQrisFile(file);
    const objectUrl = URL.createObjectURL(file);
    setQrisPreview(objectUrl);
    onUpdateSession({ errorMessage: null });
  };

  // Eksekusi Konfirmasi / Retry Checkout
  const handleConfirmCheckout = async () => {
    if (isSubmitDisabled || isProcessing) return;

    onUpdateSession({
      status: "submitting",
      errorMessage: null,
    });

    try {
      // 0. JIKA MODE OFFLINE: Simpan langsung ke IndexedDB 'sync_queue' (Hanya jika ENABLE_OFFLINE_SYNC aktif)
      if (!isOnline) {
        if (!ENABLE_OFFLINE_SYNC) {
          throw new Error(
            "Koneksi internet/server database terputus. Transaksi membutuhkan koneksi online."
          );
        }

        await saveOfflineTransaction({
          transactionId,
          transactionCode,
          transactionTime,
          paymentMethod: "tunai",
          items: snapshotItems,
          totalAmount,
          cashReceived: cashReceived || totalAmount,
          change,
          cashierId: userId,
          cashierName: cashierName || "Kasir",
        });

        if (qrisPreview) {
          URL.revokeObjectURL(qrisPreview);
          setQrisPreview(null);
        }
        setQrisFile(null);

        // Sukses dicatat secara offline
        onCheckoutSuccess({
          transactionId,
          transactionCode,
          transactionTime,
          paymentMethod: "tunai",
          items: snapshotItems,
          totalAmount,
          cashReceived: cashReceived || totalAmount,
          change,
          isOffline: true,
        });
        return;
      }

      let activeQrisPath = qrisImagePath;

      // 1. Jika metode QRIS dan belum diunggah, upload ke bucket privat 'qris-proofs'
      if (paymentMethod === "qris" && !activeQrisPath) {
        if (!qrisFile || !userId) {
          throw new Error("Bukti pembayaran QRIS dan identitas kasir diperlukan.");
        }

        const supabase = createBrowserClient();
        const ext = qrisFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const cleanName = `${Date.now()}_proof.${ext}`;
        const uploadPath = `${userId}/${cleanName}`;

        const { error: uploadError } = await supabase.storage
          .from("qris-proofs")
          .upload(uploadPath, qrisFile, {
            contentType: qrisFile.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Gagal mengunggah bukti QRIS: ${uploadError.message}`);
        }

        activeQrisPath = uploadPath;
        onUpdateSession({ qrisImagePath: uploadPath });
      }

      // 2. Susun payload menggunakan parameter sesi yang STABIL (db_new.sql: p_cash_received NULL untuk QRIS)
      const payload = {
        transactionId,
        transactionCode,
        transactionTime,
        paymentMethod,
        qrisImagePath: paymentMethod === "qris" ? activeQrisPath : null,
        items: snapshotItems,
        cashReceived: paymentMethod === "tunai" ? Number(cashReceived) : null,
      };

      // 3. Panggil Server Action checkout
      const result = await processCheckoutAction(payload);

      if (!result || !result.success) {
        const errText = (result?.error || "").toLowerCase();
        const isDuplicateRecorded =
          result?.errorCode === "WN022" || errText.includes("sudah tercatat");

        if (isDuplicateRecorded) {
          const dupMsg = `Transaksi (${transactionCode}) sudah tercatat di database sebelumnya. Silakan periksa daftar transaksi atau mulai transaksi baru.`;
          onUpdateSession({
            status: "failed",
            errorMessage: dupMsg,
          });
          setFeedbackError({
            title: "Transaksi Sudah Tercatat",
            description: dupMsg,
            meta: `Kode Sesi: ${transactionCode}`,
          });
          return;
        }

        const isNetworkErr =
          !result ||
          errText.includes("fetch") ||
          errText.includes("network") ||
          errText.includes("timeout") ||
          errText.includes("abort") ||
          errText.includes("koneksi") ||
          errText.includes("econnreset") ||
          errText.includes("failed to fetch");

        if (isNetworkErr) {
          const inDoubtMsg =
            "Koneksi terputus atau batas waktu tercapai saat menghubungi server. Sesi transaksi (" +
            transactionCode +
            ") tetap dipertahankan untuk mencegah transaksi ganda. Silakan tekan 'Coba Lagi (Rekonsiliasi Sesi)' untuk memverifikasi transaksi.";
          // Status belum pasti (in_doubt) -> pertahankan sesi transaksi untuk rekonsiliasi
          onUpdateSession({
            status: "in_doubt",
            errorMessage: inDoubtMsg,
          });
          setFeedbackError({
            title: "Koneksi Terputus (Perlu Rekonsiliasi)",
            description: inDoubtMsg,
            meta: `Kode Sesi: ${transactionCode}`,
          });
          return;
        }

        const definitiveMsg = result?.error || "Gagal memproses transaksi pada database.";
        // Error definitif dari database / validasi (misal: stok habis, harga diubah)
        onUpdateSession({
          status: "failed",
          errorMessage: definitiveMsg,
        });
        setFeedbackError({
          title: "Transaksi Gagal",
          description: definitiveMsg,
          meta: `Kode Sesi: ${transactionCode}`,
        });
        return;
      }

      // 4. Transaksi Berhasil! Bersihkan preview ObjectURL dan kirim data untuk struk
      if (qrisPreview) {
        URL.revokeObjectURL(qrisPreview);
        setQrisPreview(null);
      }
      setQrisFile(null);

      onCheckoutSuccess({
        transactionId: result.transactionId || transactionId,
        transactionCode,
        transactionTime,
        paymentMethod,
        items: snapshotItems,
        totalAmount: result.totalAmount || totalAmount,
        cashReceived:
          result.cashReceived ?? (paymentMethod === "tunai" ? cashReceived : null),
        change:
          result.change ?? (paymentMethod === "tunai" ? change : null),
        duplicate: result.duplicate || false,
      });
    } catch (err) {
      const errMessage = err.message || "";
      const isNetworkErr =
        errMessage.toLowerCase().includes("fetch") ||
        errMessage.toLowerCase().includes("network") ||
        errMessage.toLowerCase().includes("timeout") ||
        errMessage.toLowerCase().includes("abort") ||
        errMessage.toLowerCase().includes("failed to fetch");

      if (isNetworkErr) {
        const netMsg =
          "Gangguan jaringan saat memproses transaksi (" +
          transactionCode +
          "). Sesi dipertahankan agar tidak terjadi duplikasi. Silakan tekan 'Coba Lagi (Rekonsiliasi Sesi)'.";
        onUpdateSession({
          status: "in_doubt",
          errorMessage: netMsg,
        });
        setFeedbackError({
          title: "Koneksi Terputus (Perlu Rekonsiliasi)",
          description: netMsg,
          meta: `Kode Sesi: ${transactionCode}`,
        });
      } else {
        const catchMsg = errMessage || "Terjadi kesalahan saat memproses checkout.";
        onUpdateSession({
          status: "failed",
          errorMessage: catchMsg,
        });
        setFeedbackError({
          title: "Transaksi Gagal",
          description: catchMsg,
          meta: `Kode Sesi: ${transactionCode}`,
        });
      }
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen && !!session}
        onClose={handleModalClose}
        ariaLabelledBy="checkout-modal-title"
      >
      <div
        className="w-full max-w-lg rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#DEB887] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-[#2C1D11] animate-modal-card"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#DEB887]/30 bg-[#FAF6F0]/80 backdrop-blur-sm flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center text-[#8B5E34]">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <h3 id="checkout-modal-title" className="text-sm font-bold text-[#2C1D11] tracking-tight">Checkout Pembayaran</h3>
              <p className="text-[10px] text-[#6B4F35] font-mono">
                Kode: {transactionCode} {isInDoubt && <span className="text-amber-700 font-bold ml-1">(Menunggu Rekonsiliasi)</span>}
              </p>
              <p className="text-[10px] text-[#6B4F35]">
                Operator: <span className="font-semibold text-[#8B5E34]">{cashierName || "Kasir"}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleModalClose}
            disabled={isProcessing}
            className="p-1.5 rounded-xl bg-white text-[#6B4F35] hover:text-[#2C1D11] border border-[#DEB887]/50 hover:bg-[#DEB887]/20 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            aria-label="Tutup checkout"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Banner Peringatan Mode Offline */}
          {!isOnline && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 mt-1 shrink-0 animate-pulse" />
              <div className="space-y-0.5 leading-relaxed">
                <span className="font-bold text-amber-950 block">
                  {ENABLE_OFFLINE_SYNC ? "Mode Kasir Offline" : "Koneksi Internet Terputus"}
                </span>
                <p className="text-[11px] text-amber-800">
                  {ENABLE_OFFLINE_SYNC
                    ? "Koneksi internet terputus. Pembayaran Tunai akan disimpan secara lokal di perangkat dan otomatis disinkronkan ke cloud saat internet kembali. Metode QRIS dinonaktifkan sementara."
                    : "Pembayaran membutuhkan koneksi aktif ke server database. Harap sambungkan perangkat ke internet sebelum menyelesaikan transaksi."}
                </p>
              </div>
            </div>
          )}

          {/* Banner Peringatan Status In-Doubt (Timeout / Network Lag) */}
          {isInDoubt && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-400 text-amber-900 text-xs space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 font-bold text-amber-950 text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                <span>Status Transaksi Membutuhkan Rekonsiliasi</span>
              </div>
              <p className="leading-relaxed text-[11px] text-amber-800">
                {errorMessage}
              </p>
              <div className="pt-1.5 border-t border-amber-200 flex items-center justify-between text-[10px] font-mono text-amber-800">
                <span>Kode: {transactionCode}</span>
                <span>Waktu Sesi: {new Date(transactionTime).toLocaleTimeString("id-ID")} WIB</span>
              </div>
            </div>
          )}

          {/* Error Banner Biasa (Definitif) */}
          {!isInDoubt && errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {/* Rincian Ringkas Pesanan Sesi */}
          <div className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/40 space-y-2">
            <span className="text-[10px] uppercase font-bold text-[#8B5E34] tracking-wider">
              Snapshot Pesanan ({snapshotItems?.length || 0} menu)
            </span>
            <div className="max-h-36 overflow-y-auto divide-y divide-[#DEB887]/20 pr-1 text-xs">
              {snapshotItems?.map((item, idx) => (
                <div key={idx} className="py-2 flex justify-between items-start text-[#2C1D11] gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-[#2C1D11]">{item.menu_name_snapshot}</span>
                      {item.variant_name_snapshot && (
                        <span className="px-1.5 py-0.5 rounded bg-white text-[#8B5E34] text-[10px] font-bold border border-[#DEB887]/50">
                          {item.variant_name_snapshot}
                        </span>
                      )}
                      <span className="text-[#6B4F35] font-mono text-[11px]">x{item.quantity}</span>
                    </div>
                    {item.notes && (
                      <div className="text-[10px] text-amber-800 italic mt-0.5 truncate">
                        Catatan: {item.notes}
                      </div>
                    )}
                  </div>
                  <span className="font-mono tabular-nums font-semibold shrink-0 text-[#8B5E34]">
                    {formatRupiah(Number(item.unit_price) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#DEB887]/30 flex justify-between items-center">
              <span className="text-xs font-bold text-[#2C1D11]">Total Tagihan</span>
              <span className="text-base font-black font-mono tabular-nums text-[#8B5E34]">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          </div>

          {/* Pilihan Metode Pembayaran (Hanya bisa diganti jika sesi belum in_doubt) */}
          <div>
            <label className="block text-xs font-bold text-[#2C1D11] mb-2">
              Pilih Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (isInDoubt) return;
                  onUpdateSession({ paymentMethod: "tunai", errorMessage: null });
                }}
                disabled={isProcessing || isInDoubt}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                  paymentMethod === "tunai"
                    ? "bg-[#8B5E34] text-white font-black border-[#8B5E34] shadow-sm"
                    : "bg-white text-[#6B4F35] border-[#DEB887]/50 hover:bg-[#DEB887]/20 hover:text-[#2C1D11]"
                } ${isInDoubt ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>Tunai (Cash)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isInDoubt || !isOnline) return;
                  onUpdateSession({ paymentMethod: "qris", errorMessage: null });
                }}
                disabled={isProcessing || isInDoubt || !isOnline}
                title={!isOnline ? "QRIS hanya dapat digunakan saat online" : "Pembayaran QRIS"}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                  paymentMethod === "qris"
                    ? "bg-sky-600 text-white font-black border-sky-500 shadow-sm"
                    : "bg-white text-[#6B4F35] border-[#DEB887]/50 hover:bg-[#DEB887]/20 hover:text-[#2C1D11]"
                } ${isInDoubt || !isOnline ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                <span>QRIS {!isOnline && "(Online Only)"}</span>
              </button>
            </div>
          </div>

          {/* Form Pembayaran Tunai */}
          {paymentMethod === "tunai" && (
            <div className="space-y-3 p-4 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/40">
              <div>
                <label className="block text-xs font-medium text-[#2C1D11] mb-1.5">
                  Nominal Uang Diterima
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#8B5E34]">
                    Rp
                  </span>
                  <input
                    type="number"
                    min={totalAmount}
                    step="500"
                    value={cashReceived || ""}
                    onChange={(e) => {
                      onUpdateSession({
                        cashReceived: Number(e.target.value) || 0,
                        errorMessage: null,
                      });
                    }}
                    placeholder="0"
                    disabled={isProcessing || isInDoubt}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] font-mono tabular-nums text-sm input-focus-glow disabled:opacity-60 placeholder-[#9A7D60]"
                  />
                </div>
              </div>

              {/* Tombol Cepat Pilihan Uang Pas / Pecahan */}
              {!isInDoubt && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleQuickCash(totalAmount)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums bg-[#DEB887]/35 text-[#3B2616] border border-[#DEB887] hover:bg-[#DEB887]/50 transition-colors cursor-pointer"
                  >
                    Uang Pas ({formatRupiah(totalAmount)})
                  </button>
                  {[20000, 50000, 100000].map((nominal) => (
                    <button
                      key={nominal}
                      type="button"
                      onClick={() => handleQuickCash(nominal)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums text-[#3B2616] bg-white border border-[#DEB887]/60 hover:bg-[#DEB887]/20 transition-colors cursor-pointer"
                    >
                      {formatRupiah(nominal)}
                    </button>
                  ))}
                </div>
              )}

              {/* Tampilan Kembalian */}
              <div className="pt-2.5 border-t border-[#DEB887]/30 flex items-center justify-between">
                <span className="text-xs text-[#6B4F35]">Kembalian:</span>
                <span
                  className={`text-sm font-mono tabular-nums font-black ${
                    isCashInsufficient ? "text-rose-600" : "text-[#8B5E34]"
                  }`}
                >
                  {isCashInsufficient ? "Uang Kurang" : formatRupiah(change)}
                </span>
              </div>
            </div>
          )}

          {/* Form Pembayaran QRIS */}
          {paymentMethod === "qris" && (
            <div className="space-y-3 p-4 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/40">
              <div className="text-center p-3 rounded-xl bg-white text-neutral-900 mx-auto max-w-[200px] border border-neutral-300 shadow-sm">
                <div className="w-36 h-36 mx-auto bg-neutral-950 rounded-lg flex flex-col items-center justify-center p-2 text-white text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-20 h-20 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                  <span className="text-[9px] font-bold tracking-tight uppercase">QRIS Warkop NR</span>
                </div>
                <p className="text-[10px] font-bold text-neutral-800 mt-1 font-mono">
                  {formatRupiah(totalAmount)}
                </p>
              </div>

              {/* Upload Bukti Pembayaran */}
              {!qrisImagePath && !isInDoubt && (
                <div>
                  <label className="block text-xs font-medium text-[#2C1D11] mb-1.5">
                    Upload Bukti Transfer QRIS <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={isProcessing}
                    className="block w-full text-xs text-[#2C1D11] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#DEB887]/30 file:text-[#3B2616] hover:file:bg-[#DEB887]/50 file:cursor-pointer"
                  />
                  <p className="text-[10px] text-[#6B4F35] mt-1">
                    Format gambar JPG, PNG, atau WEBP (Maksimal 3 MB).
                  </p>
                </div>
              )}

              {qrisImagePath && (
                <div className="p-2.5 rounded-xl bg-[#DEB887]/25 border border-[#DEB887] text-xs text-[#3B2616] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
                  <span className="font-mono text-[11px] truncate">Bukti terunggah: {qrisImagePath}</span>
                </div>
              )}

              {qrisPreview && !qrisImagePath && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-white border border-[#DEB887]/50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrisPreview}
                    alt="Preview bukti QRIS"
                    loading="lazy"
                    decoding="async"
                    className="w-12 h-12 object-cover rounded-lg border border-[#DEB887]/50"
                  />
                  <div className="text-[11px] text-[#2C1D11] truncate flex-1">
                    <span className="font-semibold block truncate">{qrisFile?.name}</span>
                    <span className="text-[10px] text-[#6B4F35] font-mono">
                      {(qrisFile?.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                </div>
              )}

              <p className="text-[10px] text-[#6B4F35] leading-relaxed italic">
                * Upload bukti adalah prosedur verifikasi visual kasir sebelum pesanan disajikan, bukan verifikasi otomatis payment gateway.
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-[#DEB887]/30 bg-[#FAF6F0]/80 backdrop-blur-sm flex items-center gap-3 shrink-0">
          {isInDoubt ? (
            <button
              type="button"
              onClick={onResetSession}
              disabled={isProcessing}
              className="py-2.5 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 hover:text-rose-900 font-semibold text-xs border border-rose-300 transition-colors cursor-pointer"
            >
              Batalkan Sesi &amp; Mulai Baru
            </button>
          ) : (
            <button
              type="button"
              onClick={handleModalClose}
              disabled={isProcessing}
              className="py-2.5 px-4 rounded-xl bg-white hover:bg-[#DEB887]/20 text-[#4A321F] font-semibold text-xs border border-[#DEB887] transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            >
              Tutup
            </button>
          )}

          <button
            type="button"
            onClick={handleConfirmCheckout}
            disabled={isSubmitDisabled}
            className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-lg ${
              isSubmitDisabled
                ? "bg-[#FAF6F0] text-[#9A7D60] border border-[#DEB887]/30 cursor-not-allowed"
                : isInDoubt
                ? "bg-amber-500 hover:bg-amber-600 text-white shadow-md cursor-pointer font-black btn-sheen"
                : "bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] text-white font-black cursor-pointer shadow-md btn-sheen"
            }`}
          >
            {isProcessing ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Memproses Transaksi...</span>
              </>
            ) : isInDoubt ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>Coba Lagi (Rekonsiliasi Sesi)</span>
              </>
            ) : !isOnline ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                <span>Simpan Transaksi Offline ({formatRupiah(totalAmount)})</span>
              </>
            ) : (
              <span>Konfirmasi &amp; Bayar ({formatRupiah(totalAmount)})</span>
            )}
          </button>
        </div>
      </div>
    </Modal>

    <StatusFeedbackModal
      isOpen={Boolean(feedbackError)}
      type="error"
      title={feedbackError?.title || "Transaksi Gagal"}
      description={feedbackError?.description}
      meta={feedbackError?.meta}
      actionLabel="Mengerti"
      onClose={() => setFeedbackError(null)}
    />
  </>
  );
}
