/**
 * File ini dibuat untuk: Menyediakan logger terminal terstruktur tanpa dependency eksternal dengan stempel waktu WIB (Asia/Jakarta).
 * Hubungan modul: Digunakan oleh Server Actions, Services, Proxy Edge, dan GlobalRouteError untuk mencatat peringatan dan error operasional secara ringkas.
 */

/**
 * Mengambil string tanggal & jam saat ini dalam zona waktu Asia/Jakarta (WIB) untuk awalan log.
 * @returns {string} Timestamp terformat (contoh: "2026-12-09 22:00:00 WIB").
 */
function getWibTimestamp() {
  try {
    return (
      new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(new Date()) + " WIB"
    );
  } catch {
    return new Date().toISOString();
  }
}

/**
 * Mengekstrak pesan teks yang aman dibaca dari berbagai bentuk objek error.
 * @param {unknown} err Objek/string error.
 * @returns {string} Pesan error ringkas.
 */
function extractErrorMessage(err) {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err;
  return err.message || err.code || String(err);
}

/**
 * Log konfigurasi env yang kosong/fallback atau opsi yang belum disetel.
 */
export function logConfigWarn(moduleName, message, hint = "") {
  const ts = getWibTimestamp();
  const suffix = hint ? ` | Saran: ${hint}` : "";
  console.warn(`[${ts}] [CONFIG WARN] [${moduleName}] ${message}${suffix}`);
}

/**
 * Log warning runtime minor (misal signed URL gagal, fallback cache, timeout).
 */
export function logRuntimeWarn(moduleName, message, detail = "") {
  const ts = getWibTimestamp();
  const suffix = detail ? ` | Detail: ${extractErrorMessage(detail)}` : "";
  console.warn(`[${ts}] [RUNTIME WARN] [${moduleName}] ${message}${suffix}`);
}

/**
 * Log error aplikasi (Server Actions, Proxy, RPC, Services).
 */
export function logAppError(moduleName, err, suggestion = "") {
  const ts = getWibTimestamp();
  const msg = extractErrorMessage(err);
  const suffix = suggestion ? ` | Saran: ${suggestion}` : "";
  console.error(`[${ts}] [APP ERROR] [${moduleName}] ${msg}${suffix}`);
}
