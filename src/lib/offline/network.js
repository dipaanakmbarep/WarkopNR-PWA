/**
 * File ini dibuat untuk: Memeriksa keterjangkauan aktual server Supabase (anti captive portal / false-positive Wi-Fi lokal).
 * Hubungan modul: Digunakan oleh use-network-sync.js dan sync-engine.js sebelum melakukan sinkronisasi antrean transaksi.
 */

import { getSupabaseGlobalHeaders } from "@/lib/supabase/tunnel";

let lastHealthCheck = 0;
let lastHealthResult = false;
const HEALTH_CACHE_TTL_MS = 4000; // Cache 4 detik untuk mencegah spam ping

/**
 * Memeriksa apakah cloud Supabase benar-benar dapat diakses melalui endpoint health
 * @param {number} [timeoutMs=3500] Batas waktu pemeriksaan
 * @param {boolean} [force=false] Jika true, lewati cache TTL dan lakukan ping langsung
 * @returns {Promise<boolean>}
 */
export async function checkSupabaseHealth(timeoutMs = 3500, force = false) {
  // 1. Cek navigator.onLine peramban jika tersedia sebagai boolean
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.onLine === "boolean" &&
    !navigator.onLine
  ) {
    lastHealthResult = false;
    return false;
  }

  // 2. Debouncing: Gunakan hasil terbaru jika jarak panggilan < 4 detik dan tidak dipaksa
  const now = Date.now();
  if (!force && (now - lastHealthCheck < HEALTH_CACHE_TTL_MS)) {
    return lastHealthResult;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    lastHealthResult = false;
    return false;
  }

  const targetUrl = `${supabaseUrl}/auth/v1/health`;
  const tunnelHeaders = getSupabaseGlobalHeaders(supabaseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
      ...(tunnelHeaders ? { headers: tunnelHeaders } : {}),
    });

    clearTimeout(timer);
    lastHealthCheck = Date.now();
    lastHealthResult = res.ok;
    return res.ok;
  } catch {
    clearTimeout(timer);
    lastHealthCheck = Date.now();
    lastHealthResult = false;
    return false;
  }
}

/**
 * Mengambil ringkasan status konektivitas ganda
 * @returns {Promise<{ isNetworkConnected: boolean, isCloudReachable: boolean }>}
 */
export async function getNetworkState() {
  const isNetworkConnected =
    typeof navigator !== "undefined" && typeof navigator.onLine === "boolean"
      ? navigator.onLine
      : true;
  if (!isNetworkConnected) {
    return { isNetworkConnected: false, isCloudReachable: false };
  }

  const isCloudReachable = await checkSupabaseHealth();
  return { isNetworkConnected, isCloudReachable };
}
