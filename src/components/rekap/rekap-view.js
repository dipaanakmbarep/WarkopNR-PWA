"use client";

/**
 * File ini dibuat untuk: Menampilkan halaman Rekap Penjualan interaktif dengan filter periode (Harian, Mingguan, Bulanan, Rentang Tanggal), grafik, top menu, dan ekspor PDF/Excel.
 * Hubungan modul: Dirender oleh src/app/(authenticated)/rekap/page.js; memanggil getRekapDataAction, exportRekapToExcel, exportRekapToPdf, serta StatusFeedbackModal.
 */

import { useState, useTransition, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, formatJakartaDateTime, formatJakartaDate } from "@/lib/format";
import { getRekapDataAction } from "@/app/actions/rekap";
import { exportRekapToExcel } from "@/lib/export/excel";
import { exportRekapToPdf } from "@/lib/export/pdf";
import { useToast } from "@/components/ui/toast";
import StatusFeedbackModal from "@/components/ui/status-feedback-modal";

// Formatter tanggal & jam WIB tunggal di level modul untuk menghindari alokasi Intl berulang
const WIB_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const WIB_TIME_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * Mengambil tanggal hari ini dalam zona Asia/Jakarta (WIB) dengan format YYYY-MM-DD.
 * @returns {string} Tanggal WIB hari ini.
 */
function getJakartaTodayStr() {
  return WIB_DATE_FORMATTER.format(new Date());
}

/**
 * Menghitung tanggal WIB untuk N hari yang lalu dalam format YYYY-MM-DD.
 * @param {number} days Selisih hari ke belakang.
 * @returns {string} Tanggal WIB hasil perhitungan.
 */
function getJakartaDaysAgoStr(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return WIB_DATE_FORMATTER.format(d);
}

/**
 * Mengambil tanggal hari pertama bulan berjalan di zona WIB (YYYY-MM-01).
 * @returns {string} Awal bulan WIB.
 */
function getJakartaMonthStartStr() {
  const today = getJakartaTodayStr();
  const [y, m] = today.split("-");
  return `${y}-${m}-01`;
}

const NAMA_BULAN = [
  "",
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/**
 * Memformat waktu transaksi menjadi jam:menit WIB singkat untuk label grafik harian rekap.
 * @param {string|Date} dateInput Timestamp transaksi.
 * @returns {string} Jam WIB singkat atau "-".
 */
function formatTimeOnly(dateInput) {
  if (!dateInput) return "-";
  try {
    return WIB_TIME_FORMATTER.format(new Date(dateInput));
  } catch {
    return "-";
  }
}

/**
 * Komponen grafik SVG penjualan (Batang + Garis Tren) pada halaman Rekap yang menyesuaikan mode harian vs periode rentang/mingguan/bulanan.
 * @param {object} props Jenis periode, breakdown harian, transaksi harian, dan label periode.
 * @returns {JSX.Element} Kartu grafik SVG beranimasi beserta tooltip hover.
 */
function RekapSalesChart({ periodType, dailyBreakdown, transactions, periodLabel }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  // Tentukan dataset berdasarkan periode
  const isDaily = periodType === "daily";

  const chartData = useMemo(() => {
    if (isDaily) {
      if (!transactions || transactions.length === 0) return [];
      // Urutkan kronologis dari paling awal
      return [...transactions].reverse().map((t, idx) => ({
        label: formatTimeOnly(t.transaction_time),
        subLabel: t.transaction_code ? t.transaction_code.split("-").slice(-1)[0] : `#${idx + 1}`,
        revenue: Number(t.total_amount) || 0,
        count: 1,
        cash: t.payment_method === "tunai" ? Number(t.total_amount) || 0 : 0,
        qris: t.payment_method === "qris" ? Number(t.total_amount) || 0 : 0,
        extra: t.profiles?.display_name || "Kasir",
        code: t.transaction_code,
      }));
    } else {
      if (!dailyBreakdown || dailyBreakdown.length === 0) return [];
      return dailyBreakdown.map((d) => ({
        label: d.dayName ? d.dayName.slice(0, 3) : d.date.slice(-2),
        subLabel: d.date ? d.date.slice(5) : "",
        revenue: Number(d.totalRevenue) || 0,
        count: Number(d.count) || 0,
        cash: Number(d.cashRevenue) || 0,
        qris: Number(d.qrisRevenue) || 0,
        fullDate: d.date,
      }));
    }
  }, [isDaily, transactions, dailyBreakdown]);

  if (chartData.length === 0 || chartData.every((d) => d.revenue === 0)) {
    return (
      <div
        className="bg-white/85 backdrop-blur-md rounded-2xl p-6 sm:p-8 border border-[#DEB887]/50 shadow-md text-center flex flex-col items-center justify-center text-[#2C1D11] animate-card-swipe"
        style={{ "--stagger-index": 6 }}
      >
        <div className="w-12 h-12 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 text-[#8B5E34] flex items-center justify-center mb-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          </svg>
        </div>
        <h4 className="text-sm font-bold text-[#2C1D11]">Belum Ada Data Grafik pada Periode Ini</h4>
        <p className="text-xs text-[#6B4F35] mt-1 max-w-sm">
          Grafik nilai transaksi aktual akan muncul otomatis setelah transaksi tercatat pada periode {periodLabel}.
        </p>
      </div>
    );
  }

  // Dimensi SVG
  const svgWidth = 640;
  const svgHeight = 220;
  const paddingLeft = 70;
  const paddingRight = 30;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const revenues = chartData.map((d) => d.revenue);
  const rawMax = Math.max(...revenues, 10000);
  const maxRevenue = Math.ceil(rawMax / 10000) * 10000;
  const midRevenue = maxRevenue / 2;

  const stepX = chartData.length > 1 ? chartWidth / (chartData.length - 1) : chartWidth / 2;
  const barWidth = Math.max(12, Math.min(32, (chartWidth / chartData.length) * 0.5));

  const points = chartData.map((item, index) => {
    const x = chartData.length > 1 ? paddingLeft + index * stepX : paddingLeft + chartWidth / 2;
    const yRatio = item.revenue / maxRevenue;
    const y = paddingTop + chartHeight - yRatio * chartHeight;
    const barHeight = Math.max(yRatio * chartHeight, 4);
    const barY = paddingTop + chartHeight - barHeight;

    return {
      ...item,
      x,
      y,
      barX: x - barWidth / 2,
      barY,
      barWidth,
      barHeight,
    };
  });

  const linePath = points.reduce((acc, pt, idx) => {
    return `${acc} ${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`;
  }, "");

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div
      className="bg-white/85 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-[#DEB887]/50 shadow-md text-[#2C1D11] flex flex-col justify-between animate-card-swipe"
      style={{ "--stagger-index": 6 }}
    >
      {/* Header Grafik & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DEB887]/30">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#2C1D11] tracking-tight">
              Grafik Penjualan Mixed
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/50">
              {isDaily ? `${chartData.length} Transaksi` : `${chartData.length} Hari`}
            </span>
          </div>
          <p className="text-xs text-[#6B4F35] mt-0.5">
            Kombinasi nilai omzet (Bar Coklat) dan kurva tren (Line)
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#8B5E34]" />
            <span className="text-[#6B4F35] font-medium text-xs">Omzet (Bar)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#DEB887] relative flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34]" />
            </span>
            <span className="text-[#6B4F35] font-medium text-xs">Tren (Line)</span>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full overflow-hidden mt-3">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible select-none"
        >
          {/* Garis Grid Horizontal */}
          <line
            x1={paddingLeft}
            y1={paddingTop}
            x2={svgWidth - paddingRight}
            y2={paddingTop}
            stroke="rgba(222, 184, 135, 0.35)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={paddingLeft - 10}
            y={paddingTop + 4}
            textAnchor="end"
            fontSize="10"
            fill="rgba(107, 79, 53, 0.75)"
            fontFamily="monospace"
          >
            {formatRupiah(maxRevenue)}
          </text>

          <line
            x1={paddingLeft}
            y1={paddingTop + chartHeight / 2}
            x2={svgWidth - paddingRight}
            y2={paddingTop + chartHeight / 2}
            stroke="rgba(222, 184, 135, 0.35)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <text
            x={paddingLeft - 10}
            y={paddingTop + chartHeight / 2 + 4}
            textAnchor="end"
            fontSize="10"
            fill="rgba(107, 79, 53, 0.75)"
            fontFamily="monospace"
          >
            {formatRupiah(midRevenue)}
          </text>

          {/* Garis Sumbu X Dasar */}
          <line
            x1={paddingLeft}
            y1={paddingTop + chartHeight}
            x2={svgWidth - paddingRight}
            y2={paddingTop + chartHeight}
            stroke="rgba(222, 184, 135, 0.45)"
            strokeWidth="1"
          />
          <text
            x={paddingLeft - 10}
            y={paddingTop + chartHeight + 4}
            textAnchor="end"
            fontSize="10"
            fill="rgba(107, 79, 53, 0.75)"
            fontFamily="monospace"
          >
            Rp 0
          </text>

          {/* BARS */}
          {points.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g key={`bar-${idx}`} className="cursor-pointer">
                <rect
                  x={pt.barX}
                  y={pt.barY}
                  width={pt.barWidth}
                  height={pt.barHeight}
                  rx="4"
                  fill={isHovered ? "#6F4824" : "#8B5E34"}
                  fillOpacity={isHovered ? "1" : "0.9"}
                  className="transition-all duration-150 animate-chart-bar"
                  style={{ "--bar-index": Math.min(idx, 12) }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
                {/* Sumbu X Label */}
                <text
                  x={pt.x}
                  y={paddingTop + chartHeight + 16}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isHovered ? "#8B5E34" : "#2C1D11"}
                  fontWeight={isHovered ? "bold" : "normal"}
                  fontFamily="monospace"
                >
                  {pt.label}
                </text>
                {pt.subLabel && (
                  <text
                    x={pt.x}
                    y={paddingTop + chartHeight + 28}
                    textAnchor="middle"
                    fontSize="9"
                    fill="rgba(107, 79, 53, 0.70)"
                    fontFamily="monospace"
                  >
                    {pt.subLabel}
                  </text>
                )}
              </g>
            );
          })}

          <g className="animate-chart-line">
            {/* LINE PATH (Tren) */}
            <path
              d={linePath}
              fill="none"
              stroke="#DEB887"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* TITIK-TITIK LINE */}
            {points.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <circle
                  key={`point-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? "5.5" : "3.5"}
                  fill="#FAF6F0"
                  stroke="#8B5E34"
                  strokeWidth={isHovered ? "2.5" : "2"}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </g>
        </svg>

        {/* FLOATING INTERACTIVE TOOLTIP */}
        {activePoint && (
          <div
            className="absolute top-2 z-20 pointer-events-none rounded-xl p-2.5 bg-white/95 backdrop-blur-md border border-[#DEB887] shadow-xl text-xs font-mono space-y-1 animate-in fade-in zoom-in-95 duration-100 text-[#2C1D11]"
            style={{
              left: `${Math.min(Math.max((activePoint.x / svgWidth) * 100, 15), 85)}%`,
              transform: "translateX(-50%)",
            }}
          >
            <div className="flex items-center justify-between gap-4 font-sans border-b border-[#DEB887]/30 pb-1">
              <span className="font-bold text-[#2C1D11]">
                {activePoint.code || activePoint.fullDate || activePoint.label}
              </span>
              <span className="text-[10px] text-[#6B4F35]">
                {activePoint.count} Trx
              </span>
            </div>
            <div className="flex justify-between gap-4 text-[#8B5E34] font-bold text-sm">
              <span>Total:</span>
              <span>{formatRupiah(activePoint.revenue)}</span>
            </div>
            {(activePoint.cash > 0 || activePoint.qris > 0) && (
              <div className="pt-0.5 text-[10px] text-[#6B4F35] flex justify-between gap-3">
                <span>Tunai: {formatRupiah(activePoint.cash)}</span>
                <span>QRIS: {formatRupiah(activePoint.qris)}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};

let initialClientTimestamp = null;
function getInitialClientTimestamp() {
  if (!initialClientTimestamp) {
    try {
      initialClientTimestamp =
        new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date()) + " WIB";
    } catch {
      initialClientTimestamp = "- WIB";
    }
  }
  return initialClientTimestamp;
}

function getServerSnapshot() {
  return "";
}

/**
 * Komponen utama halaman Rekap Penjualan untuk Owner (global) dan Kasir (pribadi) lengkap dengan filter periode, refresh, dan ekspor dokumen.
 * @param {{ initialData: object, isOwner: boolean, userName: string }} props Data awal rekap dari server dan identitas operator.
 * @returns {JSX.Element} Tampilan lengkap Rekap Penjualan.
 */
export default function RekapView({ initialData, isOwner, userName }) {
  const router = useRouter();
  const [data, setData] = useState(
    initialData || {
      periodType: "daily",
      periodLabel: "Hari Ini",
      totalCount: 0,
      totalRevenue: 0,
      cashRevenue: 0,
      cashCount: 0,
      qrisRevenue: 0,
      qrisCount: 0,
      totalItemsSold: 0,
      topMenus: [],
      dailyBreakdown: [],
      transactions: [],
    }
  );

  const [isPending, startTransition] = useTransition();
  const [periodType, setPeriodType] = useState(data.periodType || "daily"); // 'daily' | 'weekly' | 'monthly' | 'custom'
  const [selectedDate, setSelectedDate] = useState(data.targetDate || getJakartaTodayStr());
  const [selectedWeekRef, setSelectedWeekRef] = useState(data.weekRefDate || selectedDate);
  const [selectedMonth, setSelectedMonth] = useState(data.targetMonth || new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(data.targetYear || new Date().getFullYear());
  const [customStartDate, setCustomStartDate] = useState(data.startDate || selectedDate);
  const [customEndDate, setCustomEndDate] = useState(data.endDate || selectedDate);

  const [filterMethod, setFilterMethod] = useState("all"); // 'all' | 'tunai' | 'qris'
  const [expandedId, setExpandedId] = useState(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportModal, setExportModal] = useState(null);
  const { showToast } = useToast();

  const clientInitialTimestamp = useSyncExternalStore(
    emptySubscribe,
    getInitialClientTimestamp,
    getServerSnapshot
  );
  const [manualRefreshedAt, setManualRefreshedAt] = useState(null);
  const lastRefreshedAt = manualRefreshedAt || clientInitialTimestamp;

  // Ambil data baru saat filter periode berubah
  const handleFetchReport = (overrideParams = {}, options = {}) => {
    startTransition(async () => {
      const pType = overrideParams.periodType || periodType;
      const dateVal = overrideParams.date !== undefined ? overrideParams.date : selectedDate;
      const weekVal = overrideParams.weekRefDate !== undefined ? overrideParams.weekRefDate : selectedWeekRef;
      const monthVal = overrideParams.month !== undefined ? overrideParams.month : selectedMonth;
      const yearVal = overrideParams.year !== undefined ? overrideParams.year : selectedYear;
      let startVal = overrideParams.startDate !== undefined ? overrideParams.startDate : customStartDate;
      let endVal = overrideParams.endDate !== undefined ? overrideParams.endDate : customEndDate;

      if (pType === "custom" && startVal && endVal && startVal > endVal) {
        const tmp = startVal;
        startVal = endVal;
        endVal = tmp;
        setCustomStartDate(startVal);
        setCustomEndDate(endVal);
        showToast("Tanggal awal lebih besar dari tanggal akhir — rentang otomatis disesuaikan.", "info");
      }

      const res = await getRekapDataAction({
        periodType: pType,
        date: dateVal,
        weekRefDate: weekVal,
        month: monthVal,
        year: yearVal,
        startDate: startVal,
        endDate: endVal,
      });

      if (res.error) {
        showToast(res.error, "error");
        return;
      }

      if (res.data) {
        setData(res.data);
        try {
          const nowStr = new Intl.DateTimeFormat("id-ID", {
            timeZone: "Asia/Jakarta",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          }).format(new Date());
          setManualRefreshedAt(`${nowStr} WIB`);
        } catch {
          // fallback
        }
        if (options.notifyRefresh) {
          showToast("Data rekap berhasil diperbarui.", "success");
        }
      }
    });
  };

  const handleRefresh = () => {
    handleFetchReport({}, { notifyRefresh: true });
    router.refresh();
  };

  const handleChangePeriodTab = (type) => {
    setPeriodType(type);
    handleFetchReport({ periodType: type });
  };

  const handleCustomPreset = (preset) => {
    const today = getJakartaTodayStr();
    let nextStart = today;
    const nextEnd = today;

    if (preset === "7days") {
      nextStart = getJakartaDaysAgoStr(6);
    } else if (preset === "month") {
      nextStart = getJakartaMonthStartStr();
    }

    setCustomStartDate(nextStart);
    setCustomEndDate(nextEnd);
    handleFetchReport({ periodType: "custom", startDate: nextStart, endDate: nextEnd });
  };

  const handleExportExcel = () => {
    setExportLoading(true);
    try {
      exportRekapToExcel(data);
      setExportModal({
        type: "success",
        title: "Export Excel Berhasil",
        description: `Laporan rekap periode ${data.periodLabel} berhasil dibuat dan diunduh.`,
        meta: `${data.totalCount} Transaksi • ${formatRupiah(data.totalRevenue)}`,
      });
    } catch (err) {
      setExportModal({
        type: "error",
        title: "Export Gagal",
        description: err?.message || "Gagal membuat file laporan Excel. Silakan coba lagi.",
      });
    } finally {
      setExportLoading(false);
    }
  };

  const handleExportPdf = () => {
    setExportLoading(true);
    try {
      exportRekapToPdf(data);
      setExportModal({
        type: "success",
        title: "Export PDF Berhasil",
        description: `Laporan rekap periode ${data.periodLabel} berhasil dibuat dan diunduh.`,
        meta: `${data.totalCount} Transaksi • ${formatRupiah(data.totalRevenue)}`,
      });
    } catch (err) {
      setExportModal({
        type: "error",
        title: "Export Gagal",
        description: err?.message || "Gagal membuat file laporan PDF. Silakan coba lagi.",
      });
    } finally {
      setExportLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const filteredTransactions = (data.transactions || []).filter((trx) => {
    if (filterMethod === "all") return true;
    return trx.payment_method === filterMethod;
  });

  // Persentase Tunai vs QRIS
  const totalRev = Number(data.totalRevenue) || 0;
  const cashPct = totalRev > 0 ? Math.round((Number(data.cashRevenue) / totalRev) * 100) : 0;
  const qrisPct = totalRev > 0 ? 100 - cashPct : 0;

  return (
    <div className="space-y-6">
      {/* 1. Header Banner & Actions */}
      <div
        className="rounded-2xl p-5 border border-[#DEB887]/50 bg-white/85 backdrop-blur-md shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-[#2C1D11] animate-card-swipe"
        style={{ "--stagger-index": 0 }}
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF6F0] border border-[#DEB887]/60 text-xs font-semibold tracking-wide uppercase text-[#6B4F35] mb-2">
            <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
            {isOwner ? "Rekap Penjualan Keseluruhan" : "Rekap Penjualan Anda"}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#2C1D11] tracking-tight">
            Rekap Penjualan
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4F35] mt-0.5">
            {isOwner
              ? "Laporan omzet, transaksi tunai & QRIS, dan performa menu berdasarkan periode."
              : `Ringkasan transaksi penjualan yang Anda catat (${userName}).`}
          </p>
        </div>

        {/* Action Buttons: Refresh, Print, PDF, Excel */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            disabled={exportLoading || isPending}
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6F0] hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#3B2616] text-xs font-bold transition-all shadow-2xs active:scale-95 disabled:opacity-50 cursor-pointer"
            title="Perbarui data rekap secara real-time"
            aria-label="Refresh data rekap"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className={`w-4 h-4 text-[#8B5E34] ${isPending ? "animate-spin" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>{isPending ? "Memperbarui..." : "Refresh"}</span>
          </button>

          <button
            type="button"
            disabled={exportLoading || isPending}
            onClick={handleExportPdf}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 text-xs font-bold transition-all shadow-2xs active:scale-95 disabled:opacity-50 cursor-pointer"
            title="Download Laporan Format PDF (A4)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            disabled={exportLoading || isPending}
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-bold transition-all shadow-2xs active:scale-95 disabled:opacity-50 cursor-pointer"
            title="Download Laporan Format Excel (.xlsx)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#8B5E34]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer"
            title="Cetak Halaman"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#8B5E34]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* 2. Filter Bar: Period Type Selector & Pickers */}
      <div
        className="rounded-2xl p-4 sm:p-5 border border-[#DEB887]/50 bg-white/85 backdrop-blur-md shadow-md space-y-4 print:hidden text-[#2C1D11] animate-card-swipe"
        style={{ "--stagger-index": 1 }}
      >
        {/* Period Selector Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-[#DEB887]/30">
          <div className="inline-flex rounded-xl bg-[#FAF6F0] p-1 border border-[#DEB887]/40 text-xs">
            <button
              type="button"
              onClick={() => handleChangePeriodTab("daily")}
              className={`px-4 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                periodType === "daily"
                  ? "bg-[#8B5E34] text-white shadow-xs"
                  : "text-[#6B4F35] hover:text-[#2C1D11]"
              }`}
            >
              Harian
            </button>
            <button
              type="button"
              onClick={() => handleChangePeriodTab("weekly")}
              className={`px-4 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                periodType === "weekly"
                  ? "bg-[#8B5E34] text-white shadow-xs"
                  : "text-[#6B4F35] hover:text-[#2C1D11]"
              }`}
            >
              Mingguan
            </button>
            <button
              type="button"
              onClick={() => handleChangePeriodTab("monthly")}
              className={`px-4 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                periodType === "monthly"
                  ? "bg-[#8B5E34] text-white shadow-xs"
                  : "text-[#6B4F35] hover:text-[#2C1D11]"
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => handleChangePeriodTab("custom")}
              className={`px-4 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                periodType === "custom"
                  ? "bg-[#8B5E34] text-white shadow-xs"
                  : "text-[#6B4F35] hover:text-[#2C1D11]"
              }`}
            >
              Rentang Tanggal
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#6B4F35] font-mono">
            {lastRefreshedAt && (
              <span className="hidden sm:inline-block">
                Terakhir diperbarui:{" "}
                <strong suppressHydrationWarning className="text-[#2C1D11]">
                  {lastRefreshedAt}
                </strong>
              </span>
            )}
            {lastRefreshedAt && <span>•</span>}
            <div>
              Periode: <strong className="text-[#2C1D11] font-bold">{data.periodLabel}</strong>
            </div>
          </div>
        </div>

        {/* Specific Date / Month / Week Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {periodType === "daily" && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <label htmlFor="daily-date-picker" className="text-xs text-[#6B4F35] font-semibold shrink-0">
                Pilih Tanggal:
              </label>
              <input
                id="daily-date-picker"
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  handleFetchReport({ date: e.target.value });
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-mono focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 shadow-2xs"
              />
              <button
                type="button"
                onClick={() => {
                  const today = new Date().toISOString().slice(0, 10);
                  setSelectedDate(today);
                  handleFetchReport({ date: today });
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold cursor-pointer shadow-2xs"
              >
                Hari Ini
              </button>
            </div>
          )}

          {periodType === "weekly" && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <label htmlFor="weekly-ref-picker" className="text-xs text-[#6B4F35] font-semibold shrink-0">
                Tanggal Acuan Minggu:
              </label>
              <input
                id="weekly-ref-picker"
                type="date"
                value={selectedWeekRef}
                onChange={(e) => {
                  setSelectedWeekRef(e.target.value);
                  handleFetchReport({ weekRefDate: e.target.value });
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-mono focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 shadow-2xs"
              />
              <button
                type="button"
                onClick={() => {
                  const today = new Date().toISOString().slice(0, 10);
                  setSelectedWeekRef(today);
                  handleFetchReport({ weekRefDate: today });
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold cursor-pointer shadow-2xs"
              >
                Minggu Ini
              </button>
              <span className="text-[11px] text-[#6B4F35] font-mono">
                (Senin s/d Minggu)
              </span>
            </div>
          )}

          {periodType === "monthly" && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <label htmlFor="monthly-picker" className="text-xs text-[#6B4F35] font-semibold shrink-0">
                Pilih Bulan &amp; Tahun:
              </label>
              <select
                id="monthly-picker"
                value={selectedMonth}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  setSelectedMonth(m);
                  handleFetchReport({ month: m });
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-semibold focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 cursor-pointer shadow-2xs"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m} className="bg-white text-[#2C1D11]">
                    {NAMA_BULAN[m]}
                  </option>
                ))}
              </select>

              <select
                aria-label="Pilih Tahun"
                value={selectedYear}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  setSelectedYear(y);
                  handleFetchReport({ year: y });
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-mono focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 cursor-pointer shadow-2xs"
              >
                {[2025, 2026, 2027].map((y) => (
                  <option key={y} value={y} className="bg-white text-[#2C1D11]">
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}

          {periodType === "custom" && (
            <div className="flex flex-wrap items-center gap-2.5 w-full">
              <div className="flex items-center gap-2">
                <label htmlFor="rekap-start-date" className="text-xs text-[#6B4F35] font-semibold shrink-0">
                  Dari Tanggal:
                </label>
                <input
                  id="rekap-start-date"
                  type="date"
                  value={customStartDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomStartDate(val);
                    if (val) {
                      handleFetchReport({ periodType: "custom", startDate: val, endDate: customEndDate });
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-mono focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 shadow-2xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="rekap-end-date" className="text-xs text-[#6B4F35] font-semibold shrink-0">
                  Sampai Tanggal:
                </label>
                <input
                  id="rekap-end-date"
                  type="date"
                  value={customEndDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomEndDate(val);
                    if (val) {
                      handleFetchReport({ periodType: "custom", startDate: customStartDate, endDate: val });
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs font-mono focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 shadow-2xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCustomPreset("today")}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomPreset("7days")}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  7 Hari
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomPreset("month")}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F] text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  Bulan Ini
                </button>
              </div>
            </div>
          )}

          {isPending && (
            <div className="flex items-center gap-1.5 text-xs text-[#8B5E34] font-mono animate-pulse">
              <div className="w-3.5 h-3.5 rounded-full border-2 border-[#8B5E34] border-t-transparent animate-spin" />
              <span>Memuat data periode...</span>
            </div>
          )}
        </div>
      </div>

      {/* 3. Key Metrics Cards */}
      {isPending ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 glass-skeleton border border-[#DEB887]/40" />
            ))}
          </div>
          <div className="h-56 glass-skeleton border border-[#DEB887]/40" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Omzet */}
        <div
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 border-t-2 border-t-[#8B5E34] shadow-md interactive-card animate-card-swipe text-[#2C1D11] flex flex-col justify-between"
          style={{ "--stagger-index": 2 }}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#6B4F35] uppercase tracking-wider">Total Penjualan</span>
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FAF6F0] to-[#DEB887]/35 border border-[#DEB887]/70 flex items-center justify-center text-[#8B5E34] shadow-2xs shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div
              style={{ "--stagger-index": 2 }}
              className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#8B5E34] tracking-tight leading-tight animate-kpi-number"
            >
              {formatRupiah(data.totalRevenue)}
            </div>
          </div>
          <p className="text-[11px] text-[#6B4F35] mt-2 pt-1.5 border-t border-[#DEB887]/30 font-mono tabular-nums font-medium">
            {data.totalCount} Transaksi • {data.totalItemsSold} Porsi/Cup
          </p>
        </div>

        {/* Omzet Tunai */}
        <div
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 border-t-2 border-t-[#DEB887] shadow-md interactive-card animate-card-swipe text-[#2C1D11] flex flex-col justify-between"
          style={{ "--stagger-index": 3 }}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#6B4F35] uppercase tracking-wider">Tunai (Cash)</span>
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FAF6F0] to-[#DEB887]/35 border border-[#DEB887]/70 flex items-center justify-center text-[#8B5E34] shadow-2xs shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
            <div
              style={{ "--stagger-index": 3 }}
              className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight leading-tight animate-kpi-number"
            >
              {formatRupiah(data.cashRevenue)}
            </div>
          </div>
          <p className="text-[11px] text-[#8B5E34] mt-2 pt-1.5 border-t border-[#DEB887]/30 font-mono tabular-nums font-medium">
            {data.cashCount} transaksi tunai
          </p>
        </div>

        {/* Omzet QRIS */}
        <div
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 border-t-2 border-t-sky-600 shadow-md interactive-card animate-card-swipe text-[#2C1D11] flex flex-col justify-between"
          style={{ "--stagger-index": 4 }}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#6B4F35] uppercase tracking-wider">Non-Tunai (QRIS)</span>
              <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-300 flex items-center justify-center text-sky-700 shadow-2xs shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
              </div>
            </div>
            <div
              style={{ "--stagger-index": 4 }}
              className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight leading-tight animate-kpi-number"
            >
              {formatRupiah(data.qrisRevenue)}
            </div>
          </div>
          <p className="text-[11px] text-sky-700 mt-2 pt-1.5 border-t border-[#DEB887]/30 font-mono tabular-nums font-medium">
            {data.qrisCount} transaksi QRIS
          </p>
        </div>

        {/* Total Struk & Rata-rata */}
        <div
          className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 border-t-2 border-t-[#8B5E34] shadow-md interactive-card animate-card-swipe text-[#2C1D11] flex flex-col justify-between"
          style={{ "--stagger-index": 5 }}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#6B4F35] uppercase tracking-wider">Rata-rata / Struk</span>
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#FAF6F0] to-[#DEB887]/35 border border-[#DEB887]/70 flex items-center justify-center text-[#8B5E34] shadow-2xs shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            <div
              style={{ "--stagger-index": 5 }}
              className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#2C1D11] tracking-tight leading-tight animate-kpi-number"
            >
              {formatRupiah(data.totalCount > 0 ? Math.round(data.totalRevenue / data.totalCount) : 0)}
            </div>
          </div>
          <p className="text-[11px] text-[#6B4F35] mt-2 pt-1.5 border-t border-[#DEB887]/30 font-mono tabular-nums font-medium">
            {data.totalItemsSold} item terjual
          </p>
        </div>
      </div>

      {/* 4. Grafik Penjualan Mixed */}
      <RekapSalesChart
        periodType={periodType}
        dailyBreakdown={data.dailyBreakdown}
        transactions={data.transactions}
        periodLabel={data.periodLabel}
      />
        </>
      )}

      {/* 5. Rincian Metode Pembayaran: Progress Bar Tunai vs QRIS */}
      <div
        className="bg-white/85 backdrop-blur-md rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border border-[#DEB887]/50 shadow-md text-[#2C1D11] space-y-2.5 animate-card-swipe"
        style={{ "--stagger-index": 7 }}
      >
        <div className="flex items-center justify-between border-b border-[#DEB887]/30 pb-2">
          <div className="flex items-center gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#2C1D11] tracking-tight">
              Proporsi Pembayaran: Tunai vs QRIS
            </h3>
            <span className="hidden sm:inline-block text-[10px] text-[#6B4F35]">
              • Distribusi omzet &amp; volume
            </span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#FAF6F0] border border-[#DEB887]/40 text-[#6B4F35] font-semibold">
            Total {formatRupiah(data.totalRevenue)}
          </span>
        </div>

        {/* Progress Bar Proporsi - Slim */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-semibold mb-1 font-mono">
            <span className="text-[#8B5E34] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
              Tunai {cashPct}%
            </span>
            <span className="text-sky-700 flex items-center gap-1.5">
              QRIS {qrisPct}%
              <span className="w-2 h-2 rounded-full bg-sky-500" />
            </span>
          </div>
          <div className="h-2 w-full bg-[#FAF6F0] rounded-full overflow-hidden flex border border-[#DEB887]/40 shadow-inner">
            <div
              style={{ width: `${cashPct}%`, "--stagger-index": 7 }}
              className="bg-[#8B5E34] transition-all duration-500 animate-progress-fill"
              title={`Tunai: ${cashPct}%`}
            />
            <div
              style={{ width: `${qrisPct}%`, "--stagger-index": 7 }}
              className="bg-sky-500 transition-all duration-500 animate-progress-fill"
              title={`QRIS: ${qrisPct}%`}
            />
          </div>
        </div>

        {/* 2 Kolom Ringkasan - Compact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 sm:p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-[#DEB887]/30 text-[#3B2616] border border-[#DEB887]/60">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34]" />
                Tunai (Cash)
              </span>
              <span className="font-mono font-bold text-[11px] text-[#8B5E34]">{cashPct}% Omzet</span>
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-[#2C1D11] tracking-tight my-1">
              {formatRupiah(data.cashRevenue)}
            </p>
            <div className="pt-1.5 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#6B4F35]">
              <span>Volume: <strong className="text-[#2C1D11] font-semibold">{data.cashCount} transaksi</strong></span>
              <span className="font-mono">Rata-rata: <strong className="text-[#2C1D11]">{formatRupiah(data.cashCount > 0 ? Math.round(Number(data.cashRevenue) / data.cashCount) : 0)}</strong></span>
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-sky-50 text-sky-700 border border-sky-300">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                Non-Tunai (QRIS)
              </span>
              <span className="font-mono font-bold text-[11px] text-sky-700">{qrisPct}% Omzet</span>
            </div>
            <p className="text-base sm:text-lg font-bold font-mono text-[#2C1D11] tracking-tight my-1">
              {formatRupiah(data.qrisRevenue)}
            </p>
            <div className="pt-1.5 border-t border-[#DEB887]/30 flex items-center justify-between text-[10px] text-[#6B4F35]">
              <span>Volume: <strong className="text-[#2C1D11] font-semibold">{data.qrisCount} transaksi</strong></span>
              <span className="font-mono">Rata-rata: <strong className="text-[#2C1D11]">{formatRupiah(data.qrisCount > 0 ? Math.round(Number(data.qrisRevenue) / data.qrisCount) : 0)}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Ringkasan Harian (Khusus Mingguan & Bulanan) */}
      {(periodType === "weekly" || periodType === "monthly") &&
        Array.isArray(data.dailyBreakdown) &&
        data.dailyBreakdown.length > 0 && (
          <div
            className="bg-white/85 backdrop-blur-md border border-[#DEB887]/50 rounded-2xl p-5 shadow-md space-y-3 text-[#2C1D11] animate-card-swipe"
            style={{ "--stagger-index": 8 }}
          >
            <div className="flex items-center justify-between border-b border-[#DEB887]/30 pb-2">
              <h3 className="text-sm font-bold text-[#2C1D11] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#8B5E34]" />
                Ringkasan Penjualan Per Hari ({periodType === "weekly" ? "7 Hari" : "Kalender Bulan"})
              </h3>
              <span className="text-xs font-mono text-[#6B4F35]">WIB (Asia/Jakarta)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-[#DEB887]/40 text-[#6B4F35] bg-[#DEB887]/20">
                    <th className="py-2.5 px-3">Tanggal</th>
                    <th className="py-2.5 px-3">Hari</th>
                    <th className="py-2.5 px-3 text-center">Trx</th>
                    <th className="py-2.5 px-3 text-right">Tunai (Rp)</th>
                    <th className="py-2.5 px-3 text-right">QRIS (Rp)</th>
                    <th className="py-2.5 px-3 text-right font-bold text-[#2C1D11]">Total Omzet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEB887]/20">
                  {data.dailyBreakdown.map((row) => (
                    <tr
                      key={row.date}
                      className={`hover:bg-[#DEB887]/15 transition-colors ${row.count > 0 ? "text-[#2C1D11]" : "text-[#9A7D60]"}`}
                    >
                      <td className="py-2.5 px-3 font-semibold">{row.date}</td>
                      <td className="py-2.5 px-3">{row.dayName}</td>
                      <td className="py-2.5 px-3 text-center">{row.count}</td>
                      <td className="py-2.5 px-3 text-right">{formatRupiah(row.cashRevenue)}</td>
                      <td className="py-2.5 px-3 text-right">{formatRupiah(row.qrisRevenue)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#8B5E34]">
                        {formatRupiah(row.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {/* 7. Menu Terlaris (Top Selling Menus) */}
      {Array.isArray(data.topMenus) && data.topMenus.length > 0 && (
        <div
          className="bg-white/85 backdrop-blur-md border border-[#DEB887]/50 rounded-2xl p-5 shadow-md space-y-3 text-[#2C1D11] animate-card-swipe"
          style={{ "--stagger-index": 7 }}
        >
          <div className="flex items-center justify-between border-b border-[#DEB887]/30 pb-2">
            <h3 className="text-sm font-bold text-[#2C1D11] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Menu Terlaris ({data.periodLabel})
            </h3>
            <span className="text-xs font-mono text-[#6B4F35]">
              Total {data.topMenus.length} Menu Terjual
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.topMenus.slice(0, 6).map((menu, idx) => (
              <div
                key={menu.name}
                className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5 truncate mr-2">
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                      idx === 0
                        ? "bg-amber-100 text-amber-900 border border-amber-300"
                        : idx === 1
                        ? "bg-slate-200 text-slate-800 border border-slate-300"
                        : idx === 2
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : "bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="truncate">
                    <p className="font-bold text-[#2C1D11] truncate">{menu.name}</p>
                    <p className="text-[11px] text-[#8B5E34] font-mono font-medium">{menu.quantity} porsi terjual</p>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono font-bold text-[#8B5E34]">
                  {formatRupiah(menu.revenue)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. Filter Controls & Transaction Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-[#2C1D11]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMethod("all")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterMethod === "all"
                ? "bg-[#8B5E34] text-white font-bold shadow-sm"
                : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]"
            }`}
          >
            Semua ({data.totalCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMethod("tunai")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterMethod === "tunai"
                ? "bg-[#8B5E34] text-white font-bold shadow-sm"
                : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]"
            }`}
          >
            Tunai ({data.cashCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMethod("qris")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterMethod === "qris"
                ? "bg-[#8B5E34] text-white font-bold shadow-sm"
                : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]"
            }`}
          >
            QRIS ({data.qrisCount})
          </button>
        </div>

        <p className="text-xs text-[#6B4F35] font-mono font-medium">
          Menampilkan {filteredTransactions.length} dari {data.totalCount} transaksi
        </p>
      </div>

      {/* 9. Transactions List with Items Breakdown */}
      <div
        className="bg-white/85 backdrop-blur-md border border-[#DEB887]/50 rounded-2xl overflow-hidden shadow-md text-[#2C1D11] animate-card-swipe"
        style={{ "--stagger-index": 8 }}
      >
        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center mx-auto mb-3 text-[#8B5E34]">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-sm font-bold text-[#2C1D11]">Belum Ada Transaksi</p>
            <p className="text-xs text-[#6B4F35] mt-1 max-w-sm mx-auto">
              Tidak ada catatan transaksi dengan filter yang dipilih pada periode ini ({data.periodLabel}).
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#DEB887]/20">
            {filteredTransactions.map((trx) => {
              const isExpanded = expandedId === trx.id;
              const items = Array.isArray(trx.transaction_items) ? trx.transaction_items : [];
              const itemCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
              const cashierDisplayName = trx.profiles?.display_name || "Kasir";

              return (
                <div key={trx.id} className="transition-colors hover:bg-[#DEB887]/15">
                  {/* Transaction Header Row */}
                  <div
                    onClick={() => toggleExpand(trx.id)}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleExpand(trx.id);
                      }
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                          trx.payment_method === "qris"
                            ? "bg-sky-50 text-sky-700 border border-sky-300"
                            : "bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]"
                        }`}
                      >
                        {trx.payment_method === "qris" ? (
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                          </svg>
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#2C1D11] text-sm">
                            {trx.transaction_code}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                              trx.payment_method === "qris"
                                ? "bg-sky-50 text-sky-700 border-sky-300"
                                : "bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]"
                            }`}
                          >
                            {trx.payment_method}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B4F35] font-mono mt-0.5">
                          {formatJakartaDateTime(trx.transaction_time)} • Operator: {cashierDisplayName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="text-right">
                        <div className="text-base font-bold font-mono text-[#8B5E34]">
                          {formatRupiah(trx.total_amount)}
                        </div>
                        <p className="text-xs text-[#6B4F35]">
                          {itemCount} item ({items.length} menu)
                        </p>
                      </div>

                      <div className="text-[#8B5E34] text-xs flex items-center gap-1 font-semibold">
                        <span>{isExpanded ? "Tutup" : "Detail"}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Items Breakdown */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 bg-[#FAF6F0] border-t border-[#DEB887]/30">
                      <div className="rounded-xl bg-white border border-[#DEB887]/40 p-4 space-y-3 shadow-2xs">
                        <div className="flex items-center justify-between border-b border-[#DEB887]/30 pb-2">
                          <span className="text-xs font-bold text-[#2C1D11]">Rincian Menu Pesanan</span>
                          <span className="text-xs font-mono text-[#8B5E34] font-bold">Qty x Harga</span>
                        </div>

                        <div className="space-y-2">
                          {items.map((item) => (
                            <div key={item.id || item.menu_id} className="flex items-center justify-between text-xs">
                              <div>
                                <span className="font-semibold text-[#2C1D11]">
                                  {item.menu_name_snapshot || item.menu_name}
                                </span>
                                {item.variant_name_snapshot && (
                                  <span className="text-xs text-[#8B5E34] ml-2 font-medium">
                                    ({item.variant_name_snapshot})
                                  </span>
                                )}
                                <span className="text-[#6B4F35] ml-2 font-mono">
                                  x{item.quantity} @ {formatRupiah(item.unit_price || item.price)}
                                </span>
                              </div>
                              <span className="font-mono font-bold text-[#8B5E34]">
                                {formatRupiah(item.subtotal)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Payment Breakdown */}
                        <div className="border-t border-[#DEB887]/30 pt-2.5 space-y-1 text-xs font-mono">
                          <div className="flex justify-between text-[#2C1D11]">
                            <span>Subtotal</span>
                            <span>{formatRupiah(trx.total_amount)}</span>
                          </div>
                          {trx.payment_method === "tunai" && (
                            <>
                              <div className="flex justify-between text-[#6B4F35]">
                                <span>Uang Diterima</span>
                                <span>{formatRupiah(trx.cash_received ?? trx.total_amount)}</span>
                              </div>
                              <div className="flex justify-between text-[#2C1D11] font-bold border-t border-[#DEB887]/30 pt-1">
                                <span>Kembalian</span>
                                <span>{formatRupiah(trx.change ?? 0)}</span>
                              </div>
                            </>
                          )}
                          {trx.payment_method === "qris" && trx.qris_image_path && (
                            <div className="flex justify-between text-sky-700">
                              <span>Bukti QRIS Terlampir</span>
                              <span className="truncate max-w-[200px]">{trx.qris_image_path}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <StatusFeedbackModal
        isOpen={Boolean(exportModal)}
        type={exportModal?.type || "success"}
        title={exportModal?.title}
        description={exportModal?.description}
        meta={exportModal?.meta}
        autoCloseMs={exportModal?.type === "success" ? 2600 : undefined}
        actionLabel={exportModal?.type === "success" ? "Selesai" : "Tutup"}
        onClose={() => setExportModal(null)}
      />
    </div>
  );
}
