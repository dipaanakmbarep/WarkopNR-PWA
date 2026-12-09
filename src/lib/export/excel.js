/**
 * File ini dibuat untuk: Mengekspor laporan rekapitulasi penjualan ke file Microsoft Excel (.xlsx) berisi 3 worksheet terstruktur.
 * Hubungan modul: Dipanggil oleh tombol "Export Excel" pada komponen RekapView (src/components/rekap/rekap-view.js) menggunakan library SheetJS (xlsx).
 */

import * as XLSX from "xlsx";
import { formatJakartaDateTime } from "@/lib/format";

/**
 * Mengekspor data rekapitulasi penjualan ke berkas Microsoft Excel (.xlsx).
 * Memiliki minimal 3 sheet wajib:
 * 1. Ringkasan
 * 2. Detail Transaksi
 * 3. Detail Item
 *
 * @param {object} rekapData Data rekap dari getRekapData
 */
export function exportRekapToExcel(rekapData) {
  if (!rekapData) return;

  const wb = XLSX.utils.book_new();

  // ----------------------------------------------------
  // Sheet 1: Ringkasan
  // ----------------------------------------------------
  const summaryRows = [
    { Parameter: "Laporan", Nilai: "Rekapitulasi Penjualan Warkop NR" },
    {
      Parameter: "Tipe Periode",
      Nilai:
        rekapData.periodType === "custom"
          ? "RENTANG TANGGAL"
          : (rekapData.periodType || "Harian").toUpperCase(),
    },
    { Parameter: "Periode Laporan", Nilai: rekapData.periodLabel || "-" },
    { Parameter: "Waktu Ekspor (WIB)", Nilai: formatJakartaDateTime(new Date().toISOString()) },
    { Parameter: "Total Transaksi", Nilai: rekapData.totalCount || 0 },
    { Parameter: "Total Omzet (Rp)", Nilai: rekapData.totalRevenue || 0 },
    { Parameter: "Pembayaran Tunai / Cash (Rp)", Nilai: rekapData.cashRevenue || 0 },
    { Parameter: "Jumlah Transaksi Tunai", Nilai: rekapData.cashCount || 0 },
    { Parameter: "Pembayaran QRIS (Rp)", Nilai: rekapData.qrisRevenue || 0 },
    { Parameter: "Jumlah Transaksi QRIS", Nilai: rekapData.qrisCount || 0 },
    { Parameter: "Total Item Terjual (Porsi/Cup)", Nilai: rekapData.totalItemsSold || 0 },
  ];

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  // Lebar kolom sheet Ringkasan
  wsSummary["!cols"] = [{ wch: 32 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan");

  // ----------------------------------------------------
  // Sheet 2: Detail Transaksi
  // ----------------------------------------------------
  const transactionRows = (rekapData.transactions || []).map((trx, idx) => ({
    No: idx + 1,
    "ID Transaksi": trx.id,
    "Kode Transaksi": trx.transaction_code || "-",
    "Tanggal & Waktu": formatJakartaDateTime(trx.transaction_time),
    "Kasir / Operator": trx.profiles?.display_name || "Kasir",
    "Metode Pembayaran": (trx.payment_method || "tunai").toUpperCase(),
    "Total Transaksi (Rp)": Number(trx.total_amount) || 0,
  }));

  const wsTransactions = XLSX.utils.json_to_sheet(
    transactionRows.length > 0
      ? transactionRows
      : [{ Pesan: "Tidak ada transaksi pada periode ini." }]
  );
  wsTransactions["!cols"] = [
    { wch: 6 },
    { wch: 38 },
    { wch: 22 },
    { wch: 22 },
    { wch: 20 },
    { wch: 18 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTransactions, "Detail Transaksi");

  // ----------------------------------------------------
  // Sheet 3: Detail Item
  // ----------------------------------------------------
  const itemRows = [];
  let itemCounter = 1;

  for (const trx of rekapData.transactions || []) {
    if (Array.isArray(trx.transaction_items)) {
      for (const item of trx.transaction_items) {
        itemRows.push({
          No: itemCounter++,
          "ID Transaksi": trx.id,
          "Kode Transaksi": trx.transaction_code || "-",
          "Nama Menu": item.menu_name_snapshot || "Item",
          Kuantitas: Number(item.quantity) || 0,
          "Harga Satuan (Rp)": Number(item.unit_price) || 0,
          "Subtotal (Rp)": Number(item.subtotal) || 0,
        });
      }
    }
  }

  const wsItems = XLSX.utils.json_to_sheet(
    itemRows.length > 0 ? itemRows : [{ Pesan: "Tidak ada rincian item pada periode ini." }]
  );
  wsItems["!cols"] = [
    { wch: 6 },
    { wch: 38 },
    { wch: 22 },
    { wch: 28 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsItems, "Detail Item");

  // Nama file ekspor yang deskriptif dan konsisten
  const cleanPeriod = (rekapData.periodKey || "laporan").replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `Rekap_WarkopNR_${rekapData.periodType || "harian"}_${cleanPeriod}.xlsx`;

  XLSX.writeFile(wb, fileName);
}

