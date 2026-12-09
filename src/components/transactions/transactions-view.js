"use client";

/**
 * File ini dibuat untuk: Menampilkan daftar audit seluruh transaksi penjualan khusus Owner beserta rincian pembayaran Tunai/Kembalian dan lightbox bukti QRIS.
 * Hubungan modul: Dirender oleh src/app/(authenticated)/transaksi/page.js dan memanggil getQrisProofUrlAction (src/app/actions/transaction.js).
 */

import { useState, useMemo, useCallback } from "react";
import { formatRupiah, formatJakartaDateTime, formatJakartaDate } from "@/lib/format";
import { getQrisProofUrlAction } from "@/app/actions/transaction";
import Modal from "@/components/ui/modal";

// Formatter tanggal WIB tunggal agar tidak membuat instance Intl baru pada setiap baris transaksi
const WIB_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Mengambil tanggal hari ini di zona Asia/Jakarta (WIB) berformat YYYY-MM-DD.
 * @returns {string} Tanggal WIB hari ini.
 */
function getJakartaTodayStr() {
  return WIB_DATE_FORMATTER.format(new Date());
}

/**
 * Menghitung string tanggal WIB untuk N hari yang lalu.
 * @param {number} days Jumlah hari ke belakang.
 * @returns {string} Tanggal WIB format YYYY-MM-DD.
 */
function getJakartaDaysAgoStr(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return WIB_DATE_FORMATTER.format(d);
}

/**
 * Mengambil tanggal awal bulan berjalan di zona Asia/Jakarta (YYYY-MM-01).
 * @returns {string} Tanggal hari ke-1 bulan ini.
 */
function getJakartaMonthStartStr() {
  const today = getJakartaTodayStr();
  const [y, m] = today.split("-");
  return `${y}-${m}-01`;
}

/**
 * Komponen tampilan Semua Transaksi Owner dengan pencarian, filter metode & rentang tanggal WIB, detail item, serta penampil foto bukti QRIS.
 * @param {{ initialTransactions: Array<object> }} props Daftar seluruh transaksi dari server.
 * @returns {JSX.Element} Halaman audit transaksi Owner.
 */
export default function TransactionsView({ initialTransactions }) {
  const [transactions] = useState(initialTransactions || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all"); // 'all' | 'tunai' | 'qris'
  const [startDate, setStartDate] = useState(""); // 'YYYY-MM-DD'
  const [endDate, setEndDate] = useState(""); // 'YYYY-MM-DD'
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  // State untuk Bukti QRIS
  const [qrisModalOpen, setQrisModalOpen] = useState(false);
  const [qrisUrl, setQrisUrl] = useState("");
  const [qrisLoading, setQrisLoading] = useState(false);
  const [qrisError, setQrisError] = useState("");
  const [qrisZoomScale, setQrisZoomScale] = useState(1); // 1 = fit, 1.5 = zoom, 2 = deep zoom

  // Normalisasi jika tanggal mulai lebih besar dari tanggal akhir (auto-swap)
  const isSwapped = Boolean(startDate && endDate && startDate > endDate);
  const effectiveStart = isSwapped ? endDate : startDate;
  const effectiveEnd = isSwapped ? startDate : endDate;

  // Preset kalkulasi tanggal WIB
  const todayStr = useMemo(() => getJakartaTodayStr(), []);
  const daysAgo7Str = useMemo(() => getJakartaDaysAgoStr(6), []);
  const monthStartStr = useMemo(() => getJakartaMonthStartStr(), []);

  const activePreset = useMemo(() => {
    if (!startDate && !endDate) return "all";
    if (startDate === todayStr && endDate === todayStr) return "today";
    if (startDate === daysAgo7Str && endDate === todayStr) return "7days";
    if (startDate === monthStartStr && endDate === todayStr) return "month";
    return "custom";
  }, [startDate, endDate, todayStr, daysAgo7Str, monthStartStr]);

  const handlePreset = useCallback((preset) => {
    if (preset === "all") {
      setStartDate("");
      setEndDate("");
    } else if (preset === "today") {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === "7days") {
      setStartDate(daysAgo7Str);
      setEndDate(todayStr);
    } else if (preset === "month") {
      setStartDate(monthStartStr);
      setEndDate(todayStr);
    }
  }, [todayStr, daysAgo7Str, monthStartStr]);

  const filtered = useMemo(() => {
    const normalizedQuery = searchQuery.toLowerCase().trim();

    return transactions.filter((trx) => {
      // 1. Filter metode pembayaran
      if (paymentFilter !== "all" && trx.payment_method !== paymentFilter) {
        return false;
      }

      // 2. Filter rentang tanggal (WIB YYYY-MM-DD) menggunakan formatter tunggal
      if (effectiveStart || effectiveEnd) {
        try {
          const trxDateWib = WIB_DATE_FORMATTER.format(new Date(trx.transaction_time));

          if (effectiveStart && trxDateWib < effectiveStart) {
            return false;
          }
          if (effectiveEnd && trxDateWib > effectiveEnd) {
            return false;
          }
        } catch {
          // ignore parsing error
        }
      }

      // 3. Search query (kode transaksi atau nama kasir)
      if (normalizedQuery) {
        const codeMatch = trx.transaction_code?.toLowerCase().includes(normalizedQuery);
        const cashierMatch = trx.profiles?.display_name?.toLowerCase().includes(normalizedQuery);
        return codeMatch || cashierMatch;
      }

      return true;
    });
  }, [transactions, paymentFilter, effectiveStart, effectiveEnd, searchQuery]);

  // Total nominal dari transaksi yang tersaring
  const filteredTotalRevenue = useMemo(() => {
    return filtered.reduce((acc, curr) => acc + (Number(curr.total_amount) || 0), 0);
  }, [filtered]);

  const fetchQrisUrl = useCallback(async (imagePath) => {
    setQrisLoading(true);
    setQrisError("");
    const result = await getQrisProofUrlAction(imagePath);
    setQrisLoading(false);

    if (result.success && result.signedUrl) {
      setQrisUrl(result.signedUrl);
    } else {
      setQrisError(result.error || "Gagal memuat URL bukti QRIS.");
    }
  }, []);

  const handleOpenDetail = useCallback((trx) => {
    setSelectedTransaction(trx);
    setQrisZoomScale(1);
    if (trx.payment_method === "qris" && trx.qris_image_path) {
      fetchQrisUrl(trx.qris_image_path);
    } else {
      setQrisUrl("");
      setQrisError("");
    }
  }, [fetchQrisUrl]);

  const handleCloseDetail = useCallback(() => {
    setSelectedTransaction(null);
    setQrisModalOpen(false);
    setQrisUrl("");
    setQrisError("");
    setQrisZoomScale(1);
  }, []);

  const handleOpenLightbox = useCallback(() => {
    setQrisZoomScale(1);
    setQrisModalOpen(true);
  }, []);

  return (
    <div className="space-y-6 text-[#2C1D11]">
      {/* 1. Header Banner */}
      <div
        className="rounded-2xl p-5 border border-[#DEB887]/50 bg-white/85 backdrop-blur-md shadow-md flex flex-wrap items-center justify-between gap-4 animate-card-swipe"
        style={{ "--stagger-index": 0 }}
      >
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/60">
              Manajemen Transaksi • Owner
            </span>
            <span className="text-xs text-[#6B4F35] font-mono">
              Total {transactions.length} Transaksi
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#2C1D11] tracking-tight">
            Semua Transaksi Warkop
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4F35] mt-0.5">
            Riwayat seluruh transaksi POS dari semua operator dan bukti pembayaran QRIS.
          </p>
        </div>

        {/* Counter Badge */}
        <div className="self-start sm:self-center px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 text-xs font-mono text-[#6B4F35] shadow-2xs">
          Tercatat: <span className="font-bold text-[#8B5E34]">{transactions.length}</span> Struk
        </div>
      </div>

      {/* 2. Filter & Search Controls */}
      <div
        className="rounded-2xl p-4 sm:p-5 border border-[#DEB887]/50 bg-white/85 backdrop-blur-md shadow-md space-y-4 animate-card-swipe"
        style={{ "--stagger-index": 1 }}
      >
        {/* Row 1: Search Bar & Payment Method */}
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode transaksi (mis. TRX-...) atau operator..."
              className="w-full px-4 py-2 pl-9 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] placeholder-[#9A7D60] text-xs sm:text-sm input-focus-glow shadow-2xs"
            />
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 text-[#9A7D60] absolute left-3 top-2.5 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2 text-xs text-[#9A7D60] hover:text-[#2C1D11] cursor-pointer font-medium"
              >
                ✕
              </button>
            )}
          </div>

          {/* Payment Method Filters */}
          <div className="flex items-center gap-1.5 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setPaymentFilter("all")}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer interactive-btn ${
                paymentFilter === "all"
                  ? "bg-[#8B5E34] text-white shadow-xs font-bold"
                  : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]"
              }`}
            >
              Semua Metode
            </button>
            <button
              type="button"
              onClick={() => setPaymentFilter("tunai")}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer interactive-btn ${
                paymentFilter === "tunai"
                  ? "bg-[#8B5E34] text-white shadow-xs font-bold"
                  : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]"
              }`}
            >
              Tunai
            </button>
            <button
              type="button"
              onClick={() => setPaymentFilter("qris")}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer interactive-btn ${
                paymentFilter === "qris"
                  ? "bg-sky-600 text-white shadow-xs font-bold"
                  : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]"
              }`}
            >
              QRIS
            </button>
          </div>
        </div>

        {/* Row 2: Date Range Filter & Quick Presets */}
        <div className="pt-3 border-t border-[#DEB887]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Presets Button Group */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#6B4F35] font-semibold mr-1">Preset:</span>
            <button
              type="button"
              onClick={() => handlePreset("all")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer interactive-btn ${
                activePreset === "all"
                  ? "bg-[#8B5E34] text-white font-bold shadow-2xs"
                  : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/60"
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => handlePreset("today")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer interactive-btn ${
                activePreset === "today"
                  ? "bg-[#8B5E34] text-white font-bold shadow-2xs"
                  : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/60"
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => handlePreset("7days")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer interactive-btn ${
                activePreset === "7days"
                  ? "bg-[#8B5E34] text-white font-bold shadow-2xs"
                  : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/60"
              }`}
            >
              7 Hari
            </button>
            <button
              type="button"
              onClick={() => handlePreset("month")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer interactive-btn ${
                activePreset === "month"
                  ? "bg-[#8B5E34] text-white font-bold shadow-2xs"
                  : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/60"
              }`}
            >
              Bulan Ini
            </button>
          </div>

          {/* Date Pickers (Dari - Sampai) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor="trx-start-date" className="text-xs text-[#6B4F35] font-semibold">
                Dari:
              </label>
              <input
                id="trx-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-mono focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 shadow-2xs"
              />
            </div>

            <span className="text-xs text-[#9A7D60]">—</span>

            <div className="flex items-center gap-1.5">
              <label htmlFor="trx-end-date" className="text-xs text-[#6B4F35] font-semibold">
                Sampai:
              </label>
              <input
                id="trx-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-mono focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 shadow-2xs"
              />
            </div>

            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => handlePreset("all")}
                className="px-2 py-1.5 rounded-lg bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-xs text-[#4A321F] cursor-pointer interactive-btn"
                title="Reset rentang tanggal"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Warning Badge jika rentang tanggal tertukar */}
        {isSwapped && (
          <div className="p-2.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-xs flex items-center gap-2 animate-in">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>
              Rentang tanggal otomatis diselaraskan: <strong>{effectiveStart}</strong> s.d. <strong>{effectiveEnd}</strong>
            </span>
          </div>
        )}

        {/* Status Filter Bar */}
        <div className="flex flex-wrap items-center justify-between text-xs text-[#6B4F35] pt-1 font-medium gap-2 border-t border-[#DEB887]/30 tabular-nums">
          <div>
            Menampilkan <span className="font-bold text-[#2C1D11]">{filtered.length}</span> dari {transactions.length} transaksi
            {filtered.length > 0 && (
              <span className="ml-2 pl-2 border-l border-[#DEB887]/40 text-[#8B5E34] font-mono tabular-nums font-bold">
                Total: {formatRupiah(filteredTotalRevenue)}
              </span>
            )}
          </div>
          {(effectiveStart || effectiveEnd) && (
            <div className="font-mono text-[#8B5E34] text-[11px] bg-[#FAF6F0] border border-[#DEB887]/50 px-2 py-0.5 rounded-md">
              Rentang: {effectiveStart || "Awal"} s.d. {effectiveEnd || "Sekarang"}
            </div>
          )}
        </div>
      </div>

      {/* 3. Transactions Table */}
      <div
        className="bg-white/85 backdrop-blur-md border border-[#DEB887]/50 rounded-2xl overflow-hidden shadow-md animate-card-swipe"
        style={{ "--stagger-index": 2 }}
      >
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center mx-auto mb-3 text-[#8B5E34]">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-[#2C1D11] mb-1">Tidak Ada Transaksi</h3>
            <p className="text-xs text-[#6B4F35] max-w-sm mx-auto">
              Tidak ditemukan transaksi yang cocok dengan kriteria filter pencarian atau rentang tanggal yang dipilih.
            </p>
            {(searchQuery || paymentFilter !== "all" || startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPaymentFilter("all");
                  setStartDate("");
                  setEndDate("");
                }}
                className="mt-4 px-3.5 py-1.5 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] text-white text-xs font-bold cursor-pointer shadow-xs interactive-btn"
              >
                Reset Semua Filter
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#DEB887]/25 border-b border-[#DEB887]/40 text-[#3B2616] uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Kode Transaksi</th>
                  <th className="px-5 py-3.5">Waktu Transaksi (WIB)</th>
                  <th className="px-5 py-3.5">Operator (Kasir)</th>
                  <th className="px-5 py-3.5">Metode</th>
                  <th className="px-5 py-3.5 text-right">Total Nilai</th>
                  <th className="px-5 py-3.5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEB887]/20">
                {filtered.map((trx) => {
                  const isQris = trx.payment_method === "qris";
                  const cashierName = trx.profiles?.display_name || "Kasir";

                  return (
                    <tr
                      key={trx.id}
                      className="hover:bg-[#DEB887]/15 transition-colors cursor-pointer group"
                      onClick={() => handleOpenDetail(trx)}
                    >
                      {/* Kode Transaksi */}
                      <td className="px-5 py-3.5 font-mono tabular-nums font-bold text-[#2C1D11] group-hover:text-[#8B5E34] transition-colors">
                        {trx.transaction_code}
                      </td>

                      {/* Tanggal & Waktu WIB */}
                      <td className="px-5 py-3.5 text-[#6B4F35] font-mono tabular-nums">
                        {formatJakartaDateTime(trx.transaction_time)}
                      </td>

                      {/* Operator Kasir */}
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-[#2C1D11]">{cashierName}</span>
                      </td>

                      {/* Metode Pembayaran Badge */}
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                            isQris
                              ? "bg-sky-50 text-sky-700 border-sky-300"
                              : "bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isQris ? "bg-sky-500" : "bg-[#8B5E34]"
                            }`}
                          />
                          {isQris ? "QRIS" : "Cash / Tunai"}
                        </span>
                      </td>

                      {/* Total Nilai Nominal */}
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-[#8B5E34]">
                        {formatRupiah(trx.total_amount)}
                      </td>

                      {/* Tombol Detail */}
                      <td className="px-5 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(trx)}
                          className="px-2.5 py-1 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] hover:text-[#2C1D11] font-semibold text-xs transition-colors shadow-2xs interactive-btn cursor-pointer"
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Transaction Detail Modal */}
      {selectedTransaction && (
        <Modal
          isOpen={!!selectedTransaction}
          onClose={handleCloseDetail}
          backdropClassName="bg-[#2C1D11]/45 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#DEB887] p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto animate-modal-card text-[#2C1D11]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#DEB887]/30 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#2C1D11]">Detail Transaksi</h3>
                <p className="text-xs font-mono text-[#8B5E34] font-bold mt-0.5">
                  {selectedTransaction.transaction_code}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseDetail}
                className="w-8 h-8 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] flex items-center justify-center text-[#6B4F35] hover:text-[#2C1D11] cursor-pointer shadow-2xs transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 text-xs">
              <div>
                <span className="text-[10px] text-[#6B4F35] uppercase font-semibold block">Waktu Transaksi (WIB)</span>
                <span className="font-mono font-medium text-[#2C1D11]">
                  {formatJakartaDateTime(selectedTransaction.transaction_time)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#6B4F35] uppercase font-semibold block">Operator Kasir</span>
                <span className="font-medium text-[#2C1D11]">
                  {selectedTransaction.profiles?.display_name || "Kasir"}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#6B4F35] uppercase font-semibold block">Metode Pembayaran</span>
                <span className="font-bold text-[#2C1D11] uppercase">
                  {selectedTransaction.payment_method === "qris" ? "QRIS Non-Tunai" : "Tunai (Cash)"}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#6B4F35] uppercase font-semibold block">Total Transaksi</span>
                <span className="font-mono tabular-nums font-bold text-[#8B5E34] text-sm">
                  {formatRupiah(selectedTransaction.total_amount)}
                </span>
              </div>
              {selectedTransaction.payment_method === "tunai" && (
                <>
                  <div>
                    <span className="text-[10px] text-[#6B4F35] uppercase font-semibold block">Uang Diterima</span>
                    <span className="font-mono tabular-nums font-bold text-[#2C1D11]">
                      {formatRupiah(selectedTransaction.cash_received ?? selectedTransaction.total_amount)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#6B4F35] uppercase font-semibold block">Kembalian</span>
                    <span className="font-mono tabular-nums font-bold text-[#8B5E34]">
                      {formatRupiah(selectedTransaction.change ?? 0)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Item List */}
            <div>
              <h4 className="text-xs font-bold text-[#6B4F35] uppercase tracking-wider mb-2">
                Rincian Pesanan
              </h4>
              <div className="border border-[#DEB887]/40 rounded-xl overflow-hidden divide-y divide-[#DEB887]/20 text-xs bg-[#FAF6F0]">
                {(selectedTransaction.transaction_items || []).map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-2 hover:bg-[#DEB887]/15">
                    <div className="min-w-0">
                      <p className="font-bold text-[#2C1D11] truncate">
                        {item.menu_name_snapshot}
                        {item.variant_name_snapshot && (
                          <span className="font-medium text-[#6B4F35] ml-1">
                            ({item.variant_name_snapshot})
                          </span>
                        )}
                      </p>
                      {item.notes && (
                        <p className="text-[11px] text-[#6B4F35] italic truncate">
                          Catatan: {item.notes}
                        </p>
                      )}
                      <p className="text-[11px] text-[#6B4F35] font-mono">
                        {item.quantity} x {formatRupiah(item.unit_price)}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-[#8B5E34] shrink-0">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* QRIS Proof Section (Jika Metode QRIS) */}
            {selectedTransaction.payment_method === "qris" && (
              <div className="pt-2 border-t border-[#DEB887]/30">
                <h4 className="text-xs font-bold text-[#6B4F35] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span>Bukti Pembayaran QRIS</span>
                  <span className="text-[10px] font-normal text-[#9A7D60]">(Private Bucket)</span>
                </h4>

                {qrisLoading ? (
                  <div className="p-6 text-center rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 text-xs text-[#6B4F35] flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4 text-[#8B5E34]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <span>Membuat Signed URL sementara...</span>
                  </div>
                ) : qrisError ? (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {qrisError}
                  </div>
                ) : qrisUrl ? (
                  <div className="space-y-2">
                    <div
                      className="relative rounded-xl border border-[#DEB887]/50 overflow-hidden bg-[#FAF6F0] p-2 flex items-center justify-center cursor-pointer group"
                      onClick={handleOpenLightbox}
                      title="Klik untuk memperbesar gambar"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrisUrl}
                        alt="Bukti Transfer QRIS"
                        loading="lazy"
                        decoding="async"
                        className="max-h-48 object-contain rounded-lg transition-transform duration-200 group-hover:scale-102"
                      />
                      <div className="absolute inset-0 bg-[#2C1D11]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5 backdrop-blur-2xs">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                        </svg>
                        <span>Perbesar Bukti</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#6B4F35]">
                      <span>Masa berlaku link: 5 menit</span>
                      <button
                        type="button"
                        onClick={handleOpenLightbox}
                        className="text-[#8B5E34] font-bold hover:underline cursor-pointer"
                      >
                        Lihat Ukuran Penuh
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs text-center font-mono">
                    Catatan: Transaksi QRIS ini tidak melampirkan file bukti transfer.
                  </div>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* 5. QRIS Proof Lightbox Modal */}
      {qrisModalOpen && selectedTransaction && (
        <Modal
          isOpen={qrisModalOpen && !!selectedTransaction}
          onClose={() => setQrisModalOpen(false)}
          zIndex="z-60"
          backdropClassName="bg-[#2C1D11]/60 backdrop-blur-md"
          className="p-3 sm:p-6"
        >
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#DEB887] shadow-2xl overflow-hidden animate-modal-card text-[#2C1D11]">
            {/* Lightbox Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DEB887]/30 bg-white/90">
              <div>
                <h3 className="text-sm font-bold text-[#2C1D11] flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8B5E34]" />
                  Bukti Pembayaran QRIS
                </h3>
                <p className="text-xs font-mono text-[#6B4F35] mt-0.5">
                  {selectedTransaction.transaction_code} • {selectedTransaction.profiles?.display_name || "Kasir"}
                </p>
              </div>

              {/* Zoom Controls & Close Button */}
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 p-0.5 text-xs shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setQrisZoomScale(1)}
                    className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      qrisZoomScale === 1 ? "bg-[#8B5E34] text-white shadow-2xs" : "text-[#6B4F35] hover:bg-[#DEB887]/20"
                    }`}
                    title="Ukuran Pas (Fit)"
                  >
                    1x
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrisZoomScale(1.5)}
                    className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      qrisZoomScale === 1.5 ? "bg-[#8B5E34] text-white shadow-2xs" : "text-[#6B4F35] hover:bg-[#DEB887]/20"
                    }`}
                    title="Perbesar 1.5x"
                  >
                    1.5x
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrisZoomScale(2)}
                    className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      qrisZoomScale === 2 ? "bg-[#8B5E34] text-white shadow-2xs" : "text-[#6B4F35] hover:bg-[#DEB887]/20"
                    }`}
                    title="Perbesar 2x"
                  >
                    2x
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setQrisModalOpen(false)}
                  className="w-8 h-8 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] flex items-center justify-center text-[#6B4F35] hover:text-[#2C1D11] cursor-pointer shadow-2xs transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Lightbox Body Image Viewer */}
            <div className="p-4 flex-1 overflow-auto bg-[#FAF6F0] flex items-center justify-center min-h-[300px]">
              {qrisUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrisUrl}
                  alt="Bukti QRIS Ukuran Penuh"
                  loading="lazy"
                  decoding="async"
                  style={{ transform: `scale(${qrisZoomScale})`, transformOrigin: "center center" }}
                  className="max-h-[65vh] object-contain rounded-xl shadow-lg transition-transform duration-150"
                />
              ) : (
                <div className="text-xs text-[#9A7D60]">Gambar tidak tersedia.</div>
              )}
            </div>

            {/* Lightbox Footer */}
            <div className="px-5 py-3 border-t border-[#DEB887]/30 bg-white/90 flex items-center justify-between text-xs">
              <span className="text-[#6B4F35] font-mono text-[11px]">
                Waktu: {formatJakartaDateTime(selectedTransaction.transaction_time)}
              </span>

              <div className="flex items-center gap-2">
                {qrisUrl && (
                  <a
                    href={qrisUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#DEB887] text-[#4A321F] hover:bg-[#DEB887]/20 text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#8B5E34]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    Buka Tab Baru
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setQrisModalOpen(false)}
                  className="px-4 py-1.5 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] text-white text-xs font-bold shadow-2xs cursor-pointer interactive-btn"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
