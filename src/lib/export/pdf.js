/**
 * File ini dibuat untuk: Mengekspor laporan rekapitulasi penjualan ke dokumen PDF ukuran A4 siap cetak dengan tabel rapi.
 * Hubungan modul: Dipanggil oleh tombol "Export PDF" pada komponen RekapView menggunakan library jspdf dan jspdf-autotable.
 */

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatRupiah, formatJakartaDateTime } from "@/lib/format";

/**
 * Mengekspor data rekapitulasi penjualan ke berkas PDF (Format A4).
 *
 * @param {object} rekapData Data rekap dari getRekapData
 */
export function exportRekapToPdf(rekapData) {
  if (!rekapData) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // 1. Header Laporan
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(139, 94, 52); // Classic Brown brand color
  doc.text("WARKOP NR POS", 14, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text("Laporan Rekapitulasi Penjualan", 14, 25);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Periode: ${rekapData.periodLabel || "-"}`, 14, 31);
  doc.text(`Dicetak pada: ${formatJakartaDateTime(new Date().toISOString())} WIB`, 14, 36);

  // Garis pemisah header
  doc.setDrawColor(222, 184, 135);
  doc.setLineWidth(0.5);
  doc.line(14, 39, pageWidth - 14, 39);

  // 2. Ringkasan Eksekutif (Metrics Box)
  const summaryBody = [
    [
      { content: "Total Omzet", styles: { fontStyle: "bold" } },
      { content: formatRupiah(rekapData.totalRevenue), styles: { fontStyle: "bold", textColor: [139, 94, 52] } },
      { content: "Total Transaksi", styles: { fontStyle: "bold" } },
      `${rekapData.totalCount} Transaksi`,
    ],
    [
      "Pembayaran Tunai (Cash)",
      `${formatRupiah(rekapData.cashRevenue)} (${rekapData.cashCount}x)`,
      "Total Item Terjual",
      `${rekapData.totalItemsSold} Porsi / Cup`,
    ],
    [
      "Pembayaran QRIS",
      `${formatRupiah(rekapData.qrisRevenue)} (${rekapData.qrisCount}x)`,
      "Status Laporan",
      "Lunas & Terverifikasi",
    ],
  ];

  autoTable(doc, {
    startY: 42,
    head: [[{ content: "RINGKASAN KINERJA PENJUALAN", colSpan: 4, styles: { halign: "left", fillColor: [139, 94, 52] } }]],
    body: summaryBody,
    theme: "grid",
    headStyles: { fontStyle: "bold", textColor: [255, 255, 255] },
    bodyStyles: { fontSize: 8.5 },
    columnStyles: {
      0: { cellWidth: 50 },
      1: { cellWidth: 45 },
      2: { cellWidth: 45 },
      3: { cellWidth: 42 },
    },
  });

  let currentY = doc.lastAutoTable.finalY + 8;

  // 3. Ringkasan Harian (Jika periode Mingguan, Bulanan, atau Rentang Tanggal)
  if (
    (rekapData.periodType === "weekly" ||
      rekapData.periodType === "monthly" ||
      rekapData.periodType === "custom") &&
    Array.isArray(rekapData.dailyBreakdown) &&
    rekapData.dailyBreakdown.length > 0
  ) {
    const dailyRows = rekapData.dailyBreakdown.map((d, i) => [
      i + 1,
      d.date,
      d.dayName || "-",
      d.count,
      formatRupiah(d.cashRevenue),
      formatRupiah(d.qrisRevenue),
      formatRupiah(d.totalRevenue),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [
        [
          { content: "RINGKASAN PENJUALAN HARIAN", colSpan: 7, styles: { halign: "left", fillColor: [111, 72, 36] } },
        ],
        ["No", "Tanggal", "Hari", "Trx", "Tunai (Rp)", "QRIS (Rp)", "Total Omzet (Rp)"],
      ],
      body: dailyRows,
      theme: "striped",
      headStyles: { fontSize: 8, fontStyle: "bold" },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 26 },
        2: { cellWidth: 24 },
        3: { cellWidth: 14, halign: "center" },
        4: { cellWidth: 36, halign: "right" },
        5: { cellWidth: 36, halign: "right" },
        6: { cellWidth: 36, halign: "right", fontStyle: "bold" },
      },
    });

    currentY = doc.lastAutoTable.finalY + 8;
  }

  // 4. Ringkasan Menu Terlaris (Top 5 Menu)
  if (Array.isArray(rekapData.topMenus) && rekapData.topMenus.length > 0) {
    const top5 = rekapData.topMenus.slice(0, 5).map((m, idx) => [
      idx + 1,
      m.name,
      `${m.quantity} porsi`,
      formatRupiah(m.revenue),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [
        [{ content: "5 MENU TERLARIS", colSpan: 4, styles: { halign: "left", fillColor: [111, 72, 36] } }],
        ["No", "Nama Menu", "Jumlah Terjual", "Subtotal Omzet"],
      ],
      body: top5,
      theme: "striped",
      headStyles: { fontSize: 8, fontStyle: "bold" },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 90 },
        2: { cellWidth: 40, halign: "center" },
        3: { cellWidth: 42, halign: "right", fontStyle: "bold" },
      },
    });

    currentY = doc.lastAutoTable.finalY + 8;
  }

  // 5. Tabel Rincian Transaksi
  const trxRows = (rekapData.transactions || []).map((trx, idx) => [
    idx + 1,
    trx.transaction_code || "-",
    formatJakartaDateTime(trx.transaction_time),
    trx.profiles?.display_name || "Kasir",
    (trx.payment_method || "tunai").toUpperCase(),
    formatRupiah(trx.total_amount),
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [
      [{ content: "RINCIAN SELURUH TRANSAKSI", colSpan: 6, styles: { halign: "left", fillColor: [139, 94, 52] } }],
      ["No", "Kode Transaksi", "Waktu (WIB)", "Kasir / Operator", "Metode", "Total Transaksi"],
    ],
    body: trxRows.length > 0 ? trxRows : [["-", "Tidak ada transaksi pada periode ini.", "", "", "", ""]],
    theme: "striped",
    headStyles: { fontSize: 8, fontStyle: "bold" },
    bodyStyles: { fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 38, fontStyle: "bold" },
      2: { cellWidth: 42 },
      3: { cellWidth: 38 },
      4: { cellWidth: 20, halign: "center" },
      5: { cellWidth: 34, halign: "right", fontStyle: "bold" },
    },
    didDrawPage: (data) => {
      // Footer: Nomor Halaman
      const pageNumber = doc.internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Warkop NR POS — Halaman ${data.pageNumber} dari ${pageNumber}`,
        pageWidth / 2,
        pageHeight - 8,
        { align: "center" }
      );
    },
  });

  // Nama berkas ekspor
  const cleanPeriod = (rekapData.periodKey || "laporan").replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `Rekap_WarkopNR_${rekapData.periodType || "harian"}_${cleanPeriod}.pdf`;

  doc.save(fileName);
}

