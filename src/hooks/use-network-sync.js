"use client";

/**
 * File ini dibuat untuk: Menyediakan custom hook React guna memantau status koneksi jaringan, health cloud Supabase, dan ringkasan antrean sinkronisasi.
 * Hubungan modul: Digunakan oleh POSLayout (src/components/pos/pos-layout.js) dan berinteraksi dengan sync-engine.js serta db.js.
 */

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import { syncPendingTransactions, isSyncInProgress } from "@/lib/offline/sync-engine";
import { getQueueSummary } from "@/lib/offline/db";
import { checkSupabaseHealth } from "@/lib/offline/network";
import { ENABLE_OFFLINE_SYNC } from "@/lib/config/features";

/**
 * Mendaftarkan listener browser 'online' dan 'offline' untuk useSyncExternalStore.
 * @param {Function} callback Fungsi re-render yang dipicu saat status jaringan berubah.
 * @returns {Function} Fungsi cleanup untuk melepas event listener.
 */
function subscribeOnline(callback) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

/**
 * Mengambil snapshot status navigator.onLine di sisi client browser.
 * @returns {boolean} Status online browser saat ini.
 */
function getOnlineSnapshot() {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

/**
 * Mengambil snapshot default status online saat rendering sisi server (SSR) agar bebas hydration mismatch.
 * @returns {boolean} Selalu bernilai true pada fase SSR.
 */
function getServerOnlineSnapshot() {
  return true;
}

/**
 * Hook untuk memantau status jaringan lokal, keterjangkauan cloud Supabase,
 * status sinkronisasi, dan ringkasan antrean transaksi terikat akun kasir.
 * @param {string} [currentUserId] ID pengguna aktif untuk identity scoping
 */
export function useNetworkSync(currentUserId = null, { enabled = ENABLE_OFFLINE_SYNC } = {}) {
  // Gunakan useSyncExternalStore untuk koneksi browser navigator.onLine
  // Menjamin keselarasan markup SSR dan initial client hydration pass tanpa cascading render
  const isNetworkConnected = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  );

  const [isCloudReachable, setIsCloudReachable] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [queueSummary, setQueueSummary] = useState({
    total: 0,
    pending: 0,
    synced: 0,
    conflict: 0,
    lastSync: null,
  });

  // Muat ringkasan antrean dari IndexedDB terikat kasir aktif
  const refreshSummary = useCallback(async () => {
    if (!enabled) return;
    try {
      if (typeof window !== "undefined" && window.indexedDB) {
        const summary = await getQueueSummary(currentUserId);
        setQueueSummary(summary);
      }
    } catch {
      // IndexedDB belum siap
    }
  }, [currentUserId, enabled]);

  // Eksekusi sinkronisasi antrean terikat kasir aktif
  const performSync = useCallback(async () => {
    if (!enabled || !navigator.onLine || isSyncInProgress()) return;

    // Cek keterjangkauan riil Supabase sebelum sync
    const reachable = await checkSupabaseHealth();
    setIsCloudReachable(reachable);
    if (!reachable) return;

    setIsSyncing(true);
    try {
      await syncPendingTransactions({ cashierId: currentUserId });
    } finally {
      setIsSyncing(false);
      await refreshSummary();
    }
  }, [currentUserId, enabled, refreshSummary]);

  // Listener event online, offline, dan visibilitychange
  useEffect(() => {
    let isMounted = true;

    const handleOnline = async () => {
      if (!isMounted) return;
      const reachable = await checkSupabaseHealth();
      if (isMounted) {
        setIsCloudReachable(reachable);
        if (reachable) {
          performSync();
        }
      }
    };

    const handleOffline = () => {
      if (!isMounted) return;
      setIsCloudReachable(false);
    };

    const handleVisibilityChange = async () => {
      if (document.visibilityState === "visible" && isMounted) {
        refreshSummary();
        if (navigator.onLine) {
          const reachable = await checkSupabaseHealth();
          if (isMounted) {
            setIsCloudReachable(reachable);
            if (reachable) {
              performSync();
            }
          }
        }
      }
    };

    const handleSwMessage = (event) => {
      if (event.data?.type === "TRIGGER_BACKGROUND_SYNC" && isMounted) {
        if (navigator.onLine) {
          performSync();
        }
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    if (typeof navigator !== "undefined" && navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("message", handleSwMessage);
    }

    // Initial load: Cek status konektivitas; muat antrean hanya jika ENABLE_OFFLINE_SYNC aktif
    if (!enabled) {
      if (navigator.onLine) {
        checkSupabaseHealth()
          .then((reachable) => {
            if (isMounted) setIsCloudReachable(reachable);
          })
          .catch(() => {});
      }
    } else {
      getQueueSummary(currentUserId)
        .then((summary) => {
          if (isMounted && summary) {
            setQueueSummary(summary);
          }
        })
        .then(async () => {
          if (isMounted && navigator.onLine) {
            const reachable = await checkSupabaseHealth();
            if (isMounted) {
              setIsCloudReachable(reachable);
              if (reachable) {
                performSync();
              }
            }
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (typeof navigator !== "undefined" && navigator.serviceWorker) {
        navigator.serviceWorker.removeEventListener("message", handleSwMessage);
      }
    };
  }, [currentUserId, enabled, performSync, refreshSummary]);

  return {
    isOnline: isNetworkConnected && isCloudReachable,
    isNetworkConnected,
    isCloudReachable,
    isSyncing,
    queueSummary,
    refreshSummary,
    triggerSync: performSync,
  };
}
