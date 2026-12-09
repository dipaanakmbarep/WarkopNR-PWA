/**
 * File ini dibuat untuk: Mesin sinkronisasi FIFO untuk mengirim antrean transaksi offline ke Server Action processCheckoutAction secara aman.
 * Hubungan modul: Menggunakan db.js (IndexedDB), network.js, createClient() auth, serta Web Locks API + LocalStorage Heartbeat Lease.
 */

import {
  getPendingTransactions,
  updateQueueTransaction,
  setMetadata,
  recoverSyncingTransactions,
} from "./db.js";
import { processCheckoutAction } from "@/app/actions/checkout";
import { checkSupabaseHealth } from "./network.js";
import { createClient } from "@/lib/supabase/client";

// Mutex in-memory untuk mencegah eksekusi sinkronisasi paralel di tab lokal yang sama
let isSyncRunning = false;

// Nama lock lintas-tab Web Locks API
const SYNC_LOCK_NAME = "warkopnr_pos_sync_queue";

// Konfigurasi Fallback Storage Lock & Retry Engine
const FALLBACK_LOCK_KEY = "warkopnr_pos_tab_lock_v2";
const FALLBACK_TTL_MS = 25000;
const HEARTBEAT_INTERVAL_MS = 5000;
export const MAX_SYNC_RETRIES = 5;

/**
 * Menghitung waktu tunda (exponential backoff) dalam milidetik
 * @param {number} retryCount
 * @returns {number}
 */
export function calculateBackoffMs(retryCount) {
  const safeCount = Math.max(0, Number(retryCount) || 0);
  return Math.min(30000, 1000 * Math.pow(2, safeCount));
}

/**
 * Eksekutor pembungkus fungsi sinkronisasi dengan Web Locks API (atau fallback LocalStorage ber-Heartbeat)
 * @param {Function} fn
 * @returns {Promise<any>}
 */
export async function runWithSyncLock(fn) {
  // 1. MEKANISME UTAMA: Web Locks API
  if (
    typeof navigator !== "undefined" &&
    navigator.locks &&
    typeof navigator.locks.request === "function"
  ) {
    try {
      return await navigator.locks.request(
        SYNC_LOCK_NAME,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            // Lock sedang dipegang oleh tab browser lain
            return { status: "locked_by_other_tab" };
          }
          return await fn();
        }
      );
    } catch {
      // Fallback aman jika browser melemparkan SecurityError pada Web Locks
    }
  }

  // 2. MEKANISME FALLBACK: Storage Lock dengan Lease Heartbeat & Token Kepemilikan Unik
  if (typeof window === "undefined" || !window.localStorage) {
    // Lingkungan tanpa window/storage: jalankan langsung dengan local in-memory mutex
    return await fn();
  }

  const now = Date.now();
  const rawLock = window.localStorage.getItem(FALLBACK_LOCK_KEY);
  let existingLock = null;

  if (rawLock) {
    try {
      existingLock = JSON.parse(rawLock);
    } catch {
      existingLock = null;
    }
  }

  // Cek apakah lock sedang dipegang tab lain dan belum kedaluwarsa (aktif)
  if (existingLock && typeof existingLock.expiresAt === "number") {
    if (now < existingLock.expiresAt) {
      return { status: "locked_by_other_tab" };
    }
    // Jika now >= existingLock.expiresAt, tab pemilik sebelumnya crash/tutup -> lock kedaluwarsa diambil alih
  }

  // Hasilkan token unik pemilik lock
  const myOwnerId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `tab_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  // Tulis lock baru dengan masa kedaluwarsa awal
  const newLock = {
    ownerId: myOwnerId,
    acquiredAt: now,
    expiresAt: now + FALLBACK_TTL_MS,
  };

  try {
    window.localStorage.setItem(FALLBACK_LOCK_KEY, JSON.stringify(newLock));
  } catch {
    return { status: "lock_failed" };
  }

  // Lease Heartbeat: Perpanjang expiresAt setiap 5 detik selama proses sync aktif berjalan
  const heartbeatTimer = setInterval(() => {
    try {
      const currentRaw = window.localStorage.getItem(FALLBACK_LOCK_KEY);
      if (currentRaw) {
        const currentLock = JSON.parse(currentRaw);
        if (currentLock && currentLock.ownerId === myOwnerId) {
          currentLock.expiresAt = Date.now() + FALLBACK_TTL_MS;
          window.localStorage.setItem(FALLBACK_LOCK_KEY, JSON.stringify(currentLock));
        } else {
          // Kepemilikan telah berpindah atau dicabut, hentikan heartbeat
          clearInterval(heartbeatTimer);
        }
      }
    } catch {
      // Abaikan error heartbeat
    }
  }, HEARTBEAT_INTERVAL_MS);

  try {
    return await fn();
  } finally {
    // Hentikan heartbeat segera saat proses selesai
    clearInterval(heartbeatTimer);

    // KETENTUAN MUTLAK: Hanya pemilik lock sah yang berhak melepaskan lock miliknya!
    try {
      const finalRaw = window.localStorage.getItem(FALLBACK_LOCK_KEY);
      if (finalRaw) {
        const finalLock = JSON.parse(finalRaw);
        if (finalLock && finalLock.ownerId === myOwnerId) {
          window.localStorage.removeItem(FALLBACK_LOCK_KEY);
        }
      }
    } catch {
      // Abaikan error cleanup
    }
  }
}

/**
 * Menjalankan proses sinkronisasi antrean transaksi 'pending_sync' ke Supabase
 * @param {Object} [options]
 * @param {Function} [options.onProgress] Callback kemajuan (opsional)
 * @returns {Promise<{ status?: string, processed: number, synced: number, conflicts: number, errors: number, skippedOtherCashier: number, invalidIdentity: number }>}
 */
export async function syncPendingTransactions(options = {}) {
  const { onProgress } = options;

  if (isSyncRunning) {
    return { status: "already_running" };
  }

  // 1. Cek navigator.onLine lokal jika didefinisikan sebagai boolean
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.onLine === "boolean" &&
    !navigator.onLine
  ) {
    return { status: "offline" };
  }

  // 2. Health check riil ke cloud Supabase (anti captive-portal)
  const isCloudReachable = await checkSupabaseHealth();
  if (!isCloudReachable) {
    return { status: "cloud_unreachable" };
  }

  // 3. Bungkus seluruh eksekusi sinkronisasi dengan Web Locks API / Fallback Lock
  return await runWithSyncLock(async () => {
    if (isSyncRunning) {
      return { status: "already_running" };
    }

    isSyncRunning = true;

    const summary = {
      processed: 0,
      synced: 0,
      conflicts: 0,
      errors: 0,
      failed: 0,
      skippedOtherCashier: 0,
      invalidIdentity: 0,
    };

    try {
      // 4. CRASH RECOVERY: HANYA dieksekusi di dalam lock sah yang berhasil diperoleh
      await recoverSyncingTransactions();

      // 5. STRICT IDENTITY VERIFICATION: Verifikasi langsung sesi aktif dari Supabase auth.getUser()
      // DILARANG mengandalkan fallback state React semata
      let activeUserId = null;
      try {
        const supabase = createClient();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user || !user.id) {
          return { status: "unauthenticated" };
        }
        activeUserId = user.id;
      } catch {
        return { status: "unauthenticated" };
      }

      // 6. Ambil antrean transaksi pending
      const pendingList = await getPendingTransactions();

      if (pendingList.length === 0) {
        return summary;
      }

      // 7. Proses antrean secara berurutan (Serial / FIFO)
      for (const item of pendingList) {
        // VALIDASI ATURAN B1 & B3: cashier_id null, undefined, kosong, atau tidak valid
        const rawCashierId = item.cashier_id;
        const isValidCashierId =
          typeof rawCashierId === "string" && rawCashierId.trim().length > 0;

        if (!isValidCashierId) {
          // Transaksi tanpa identitas kasir yang sah:
          // DILARANG dikirim ke server. Tandai 'conflict' untuk pemeriksaan manual tanpa menghapus data atau mengubah payload.
          await updateQueueTransaction(item.transaction_id, {
            sync_status: "conflict",
            conflict_at: new Date().toISOString(),
            last_error: "Transaksi tidak memiliki identitas kasir valid (cashier_id kosong). Diperlukan pemeriksaan manual.",
          });
          summary.conflicts++;
          summary.invalidIdentity++;
          continue;
        }

        // VALIDASI ATURAN B2 & B4: Transaksi milik kasir lain
        if (rawCashierId !== activeUserId) {
          // DILARANG dikirim ke server atas nama akun lain!
          // Jangan ubah cashier_id, jangan ubah payload, jangan hapus antrean, pertahankan pending.
          summary.skippedOtherCashier++;
          continue;
        }

        // Identitas valid dan cocok persis dengan activeUserId -> Lanjutkan proses sinkronisasi
        summary.processed++;

        if (onProgress) {
          onProgress({ current: summary.processed, total: pendingList.length, item });
        }

        // Tandai status 'processing' di antrean lokal
        await updateQueueTransaction(item.transaction_id, {
          sync_status: "processing",
        });

        // Susun payload menggunakan parameter sesi stabil & timestamp transaksi offline asli
        const method = item.payment_method || "tunai";
        const payload = {
          transactionId: item.transaction_id,
          transactionCode: item.transaction_code,
          transactionTime: item.transaction_time,
          paymentMethod: method,
          qrisImagePath: null, // Transaksi offline hanya Tunai
          items: item.items_snapshot,
          cashReceived: method === "tunai" ? (item.cash_received || item.total_amount) : null,
        };

        try {
          const result = await processCheckoutAction(payload);

          if (result && result.success) {
            // Berhasil tersinkronisasi ke server Supabase (termasuk rekonsiliasi idempotensi duplikasi)
            await updateQueueTransaction(item.transaction_id, {
              sync_status: "synced",
              synced_at: new Date().toISOString(),
              last_error: null,
            });
            summary.synced++;
          } else {
            const rawError = result?.error || "Ditolak oleh validasi server.";
            const errText = rawError.toLowerCase();
            const isNetworkError =
              !result ||
              errText.includes("fetch") ||
              errText.includes("network") ||
              errText.includes("timeout") ||
              errText.includes("abort") ||
              errText.includes("koneksi") ||
              errText.includes("econnreset") ||
              errText.includes("failed to fetch");

            if (isNetworkError) {
              const currentRetries = (item.retry_count || 0) + 1;
              if (currentRetries >= MAX_SYNC_RETRIES) {
                // Melampaui batas maksimal retry -> Tandai 'failed'
                await updateQueueTransaction(item.transaction_id, {
                  sync_status: "failed",
                  retry_count: currentRetries,
                  last_error: `Gagal setelah ${MAX_SYNC_RETRIES}x percobaan: ${rawError}`,
                });
                summary.failed++;
              } else {
                // Terapkan exponential backoff
                const backoffMs = calculateBackoffMs(currentRetries - 1);
                const nextRetryAt = new Date(Date.now() + backoffMs).toISOString();
                await updateQueueTransaction(item.transaction_id, {
                  sync_status: "pending",
                  retry_count: currentRetries,
                  next_retry_at: nextRetryAt,
                  last_error: `Koneksi terputus (${currentRetries}/${MAX_SYNC_RETRIES}, coba lagi dalam ${Math.round(backoffMs / 1000)} dtk): ${rawError}`,
                });
                summary.errors++;
              }
              // Hentikan iterasi jika koneksi cloud terputus
              break;
            } else {
              // Penolakan permanen validasi server (stok tidak cukup, menu/varian nonaktif, perubahan harga, dll.)
              // DILARANG menghapus atau mengubah payload transaksi
              await updateQueueTransaction(item.transaction_id, {
                sync_status: "conflict",
                conflict_at: new Date().toISOString(),
                last_error: rawError,
              });
              summary.conflicts++;
            }
          }
        } catch (err) {
          const rawMessage = err.message || "Kesalahan internal sinkronisasi.";
          const errMessage = rawMessage.toLowerCase();
          const isNetworkErr =
            errMessage.includes("fetch") ||
            errMessage.includes("network") ||
            errMessage.includes("timeout") ||
            errMessage.includes("failed to fetch");

          if (isNetworkErr) {
            const currentRetries = (item.retry_count || 0) + 1;
            if (currentRetries >= MAX_SYNC_RETRIES) {
              await updateQueueTransaction(item.transaction_id, {
                sync_status: "failed",
                retry_count: currentRetries,
                last_error: `Gagal setelah ${MAX_SYNC_RETRIES}x percobaan: ${rawMessage}`,
              });
              summary.failed++;
            } else {
              const backoffMs = calculateBackoffMs(currentRetries - 1);
              const nextRetryAt = new Date(Date.now() + backoffMs).toISOString();
              await updateQueueTransaction(item.transaction_id, {
                sync_status: "pending",
                retry_count: currentRetries,
                next_retry_at: nextRetryAt,
                last_error: `Gangguan jaringan (${currentRetries}/${MAX_SYNC_RETRIES}): ${rawMessage}`,
              });
              summary.errors++;
            }
            break;
          } else {
            await updateQueueTransaction(item.transaction_id, {
              sync_status: "conflict",
              conflict_at: new Date().toISOString(),
              last_error: rawMessage,
            });
            summary.conflicts++;
          }
        }
      }

      // Catat timestamp sinkronisasi transaksi terakhir
      await setMetadata("last_transaction_sync", new Date().toISOString());
    } finally {
      isSyncRunning = false;
    }

    return summary;
  });
}

/**
 * Mengecek ketersediaan proses sinkronisasi saat ini pada tab ini
 * @returns {boolean}
 */
export function isSyncInProgress() {
  return isSyncRunning;
}
