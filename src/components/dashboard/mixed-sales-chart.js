"use client";

/**
 * File ini dibuat untuk: Menampilkan grafik penjualan campuran (Bar + Line SVG) interaktif dari 5 transaksi terakhir pada Dashboard.
 * Hubungan modul: Dirender oleh halaman Dashboard (src/app/(authenticated)/page.js) menggunakan utilitas formatRupiah dan formatJakartaDateTime.
 */

import { useState } from "react";
import { formatRupiah, formatJakartaDateTime } from "@/lib/format";

/**
 * Memformat waktu transaksi menjadi string jam ringkas WIB (HH.mm) untuk label sumbu X grafik.
 * @param {string|Date} dateInput Timestamp transaksi.
 * @returns {string} Jam WIB ringkas atau "-".
 */
function formatTimeOnly(dateInput) {
  if (!dateInput) return "-";
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return "-";
    const utcMs = d.getTime() + d.getTimezoneOffset() * 60000;
    const j = new Date(utcMs + 7 * 3600000);
    return `${String(j.getHours()).padStart(2, "0")}.${String(j.getMinutes()).padStart(2, "0")}`;
  } catch {
    return "-";
  }
}

/**
 * Komponen grafik SVG Mixed (Batang + Garis Tren) lengkap dengan tooltip interaktif saat hover titik data.
 * @param {{ recentTransactions: Array<object> }} props Daftar 5 transaksi terbaru dari server.
 * @returns {JSX.Element} Kartu grafik SVG beranimasi.
 */
export default function MixedSalesChart({ recentTransactions }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!recentTransactions || recentTransactions.length === 0) {
    return (
      <div
        className="bg-white/85 backdrop-blur-md rounded-2xl p-6 sm:p-8 border border-[#DEB887]/50 shadow-md text-center flex flex-col items-center justify-center text-[#2C1D11] animate-card-swipe"
        style={{ "--stagger-index": 4 }}
      >
        <div className="w-12 h-12 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 text-[#8B5E34] flex items-center justify-center mb-3">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          </svg>
        </div>
        <h4 className="text-sm font-bold text-[#2C1D11]">Belum Ada Data Grafik Transaksi</h4>
        <p className="text-xs text-[#6B4F35] mt-1 max-w-sm">
          Grafik nilai transaksi aktual akan muncul otomatis setelah transaksi pertama tercatat di sistem.
        </p>
      </div>
    );
  }

  // Urutkan transaksi dari yang paling lama ke paling baru (kronologis) dari batch 5 transaksi terakhir
  const items = [...recentTransactions].reverse();

  // Dimensi ViewBox SVG
  const svgWidth = 640;
  const svgHeight = 240;
  const paddingLeft = 70;
  const paddingRight = 40;
  const paddingTop = 30;
  const paddingBottom = 45;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const amounts = items.map((t) => Number(t.total_amount) || 0);
  const rawMax = Math.max(...amounts, 10000);
  // Pembulatan ke kelipatan 5.000 atau 10.000 terdekat
  const maxAmount = Math.ceil(rawMax / 10000) * 10000;
  const midAmount = maxAmount / 2;

  // Koordinat titik
  const stepX = items.length > 1 ? chartWidth / (items.length - 1) : chartWidth / 2;
  const barWidth = 32;

  const points = items.map((item, index) => {
    const amount = Number(item.total_amount) || 0;
    const x = items.length > 1 ? paddingLeft + index * stepX : paddingLeft + chartWidth / 2;
    const yRatio = amount / maxAmount;
    const y = paddingTop + chartHeight - yRatio * chartHeight;
    const barHeight = Math.max(yRatio * chartHeight, 4);
    const barY = paddingTop + chartHeight - barHeight;

    return {
      item,
      amount,
      x,
      y,
      barX: x - barWidth / 2,
      barY,
      barHeight,
      timeFormatted: formatTimeOnly(item.transaction_time),
      codeSnippet: item.transaction_code ? item.transaction_code.split("-").slice(-1)[0] : `#${index + 1}`,
    };
  });

  // Buat path SVG untuk garis tren
  const linePath = points.reduce((acc, pt, idx) => {
    return `${acc} ${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`;
  }, "");

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div
      className="bg-white/85 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-[#DEB887]/50 shadow-md flex flex-col justify-between text-[#2C1D11] animate-card-swipe"
      style={{ "--stagger-index": 4 }}
    >
      {/* Header Grafik & Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DEB887]/30">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#2C1D11] tracking-tight">
              Grafik Penjualan Mixed
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/50">
              {items.length} Transaksi Terakhir
            </span>
          </div>
          <p className="text-[11px] text-[#6B4F35] mt-0.5">
            Kombinasi nilai nominal per transaksi (Bar) dan kurva tren (Line)
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#8B5E34]" />
            <span className="text-[#6B4F35] font-medium text-[11px]">Nilai Transaksi (Bar)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-[#DEB887] relative flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34]" />
            </span>
            <span className="text-[#6B4F35] font-medium text-[11px]">Tren Transaksi (Line)</span>
          </div>
        </div>
      </div>

      {/* Floating Info Tooltip */}
      <div className="h-10 my-2 flex items-center justify-between px-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 text-xs">
        {activePoint ? (
          <div className="flex items-center justify-between w-full font-mono text-[11px] animate-in">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#2C1D11]">{activePoint.item.transaction_code}</span>
              <span className="text-[#6B4F35]">• {activePoint.timeFormatted} WIB</span>
              <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold uppercase ${
                activePoint.item.payment_method === "qris" ? "bg-sky-50 text-sky-700 border border-sky-300" : "bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]"
              }`}>
                {activePoint.item.payment_method === "qris" ? "QRIS" : "Tunai"}
              </span>
            </div>
            <span className="font-bold text-[#8B5E34] text-xs">
              {formatRupiah(activePoint.amount)}
            </span>
          </div>
        ) : (
          <span className="text-[#9A7D60] text-[11px] italic">
            Arahkan kursor atau sentuh bar / titik untuk melihat rincian transaksi
          </span>
        )}
      </div>

      {/* SVG Canvas */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto min-w-[500px] select-none"
        >
          {/* Grid lines horizontal */}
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
            {formatRupiah(maxAmount)}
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
            {formatRupiah(midAmount)}
          </text>

          <line
            x1={paddingLeft}
            y1={paddingTop + chartHeight}
            x2={svgWidth - paddingRight}
            y2={paddingTop + chartHeight}
            stroke="rgba(222, 184, 135, 0.40)"
            strokeWidth="1.5"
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

          {/* 1. Bar Elements */}
          {points.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={`bar-${idx}`}
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* Invisible hover zone */}
                <rect
                  x={pt.barX - 8}
                  y={paddingTop}
                  width={barWidth + 16}
                  height={chartHeight}
                  fill="transparent"
                />
                {/* Actual Bar */}
                <rect
                  x={pt.barX}
                  y={pt.barY}
                  width={barWidth}
                  height={pt.barHeight}
                  rx={6}
                  fill={isHovered ? "#6F4824" : "#8B5E34"}
                  opacity={hoveredIdx !== null && !isHovered ? 0.45 : 0.9}
                  className="transition-all duration-200 animate-chart-bar"
                  style={{ "--bar-index": idx }}
                />
                {/* X-Axis Label */}
                <text
                  x={pt.x}
                  y={paddingTop + chartHeight + 16}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill={isHovered ? "#8B5E34" : "#2C1D11"}
                  fontFamily="monospace"
                >
                  {pt.codeSnippet}
                </text>
                <text
                  x={pt.x}
                  y={paddingTop + chartHeight + 28}
                  textAnchor="middle"
                  fontSize="9"
                  fill="rgba(107, 79, 53, 0.70)"
                  fontFamily="monospace"
                >
                  {pt.timeFormatted}
                </text>
              </g>
            );
          })}

          <g className="animate-chart-line">
            {/* 2. Line Element */}
            <path
              d={linePath}
              fill="none"
              stroke="#DEB887"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 3. Node Points */}
            {points.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <circle
                  key={`node-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5.5 : 4}
                  fill="#FAF6F0"
                  stroke="#8B5E34"
                  strokeWidth={isHovered ? 3 : 2}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}

