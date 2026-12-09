/**
 * File ini dibuat untuk: Utilitas pemformatan mata uang Rupiah dan tanggal/waktu zona Asia/Jakarta (WIB) secara deterministik.
 * Hubungan modul: Dipanggil oleh hampir seluruh komponen UI (Header, Dashboard, POS, Struk, Rekap, Transaksi, dan Export PDF/Excel) agar SSR dan CSR 100% sinkron.
 */

const INDO_DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const INDO_MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];
const INDO_MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

/**
 * Mengonversi objek Date atau string ISO ke komponen kalender dan jam zona Asia/Jakarta (UTC+7).
 * @param {Date|string|number} dateInput Input tanggal/waktu sumber.
 * @returns {object|null} Pecahan tahun, bulan, tanggal, hari, jam, menit, detik WIB.
 */
function getJakartaParts(dateInput) {
  if (!dateInput) return null;
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return null;

  // Normalisasi ke zona waktu Asia/Jakarta (WIB: UTC+7)
  const utcMs = d.getTime() + d.getTimezoneOffset() * 60000;
  const jakartaMs = utcMs + 7 * 3600000;
  const j = new Date(jakartaMs);

  return {
    year: j.getFullYear(),
    monthIndex: j.getMonth(),
    date: j.getDate(),
    dayIndex: j.getDay(),
    hours: String(j.getHours()).padStart(2, "0"),
    minutes: String(j.getMinutes()).padStart(2, "0"),
    seconds: String(j.getSeconds()).padStart(2, "0"),
  };
}

/**
 * Memformat angka nominal menjadi string mata uang Rupiah Indonesia tanpa desimal.
 * @param {number|string} amount Nominal uang yang akan diformat.
 * @returns {string} String berformat Rupiah (contoh: "Rp 15.000").
 */
export function formatRupiah(amount) {
  const num = typeof amount === "number" ? amount : Number(amount) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Memformat tanggal lengkap berbahasa Indonesia dalam zona waktu WIB (contoh: "Senin, 9 Desember 2026").
 * @param {Date|string|number} [dateInput] Tanggal input (default: waktu sekarang).
 * @returns {string} String tanggal lengkap WIB.
 */
export function formatJakartaDate(dateInput) {
  const parts = getJakartaParts(dateInput || new Date());
  if (!parts) return "-";
  const dayName = INDO_DAYS[parts.dayIndex];
  const monthName = INDO_MONTHS[parts.monthIndex];
  return `${dayName}, ${parts.date} ${monthName} ${parts.year}`;
}

/**
 * Memformat tanggal dan jam ringkas WIB (contoh: "09 Des 2026, 14.30").
 * @param {Date|string|number} dateInput Waktu transaksi atau aktivitas.
 * @returns {string} String tanggal & jam ringkas atau "-" jika kosong.
 */
export function formatJakartaDateTime(dateInput) {
  if (!dateInput) return "-";
  const parts = getJakartaParts(dateInput);
  if (!parts) return "-";
  const monthShort = INDO_MONTHS_SHORT[parts.monthIndex];
  const dateStr = String(parts.date).padStart(2, "0");
  return `${dateStr} ${monthShort} ${parts.year}, ${parts.hours}.${parts.minutes}`;
}

/**
 * Memformat jam berjalan WIB lengkap dengan detik untuk header aplikasi (contoh: "14:30:05 WIB").
 * @param {Date|string|number} [dateInput] Objek waktu (default: waktu sekarang).
 * @returns {string} Jam lokal berakhiran WIB.
 */
export function formatJakartaTime(dateInput) {
  const parts = getJakartaParts(dateInput || new Date());
  if (!parts) return "-";
  return `${parts.hours}:${parts.minutes}:${parts.seconds} WIB`;
}
