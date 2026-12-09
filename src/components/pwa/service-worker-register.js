"use client";

/**
 * File ini dibuat untuk: Mengelola registrasi Service Worker produksi (/sw.js) serta membersihkan cache lama di mode development.
 * Hubungan modul: Dirender satu kali di RootLayout (src/app/layout.js).
 */

import { useEffect } from "react";

/**
 * Mendaftarkan Service Worker PWA di sisi client.
 * Memastikan proteksi terhadap caching stale Next.js chunks di mode development
 * dan manajemen transisi versi cache yang bersih di production.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    // Di lingkungan development / local, unregister seluruh Service Worker
    // untuk mencegah caching stale Turbopack/Next.js JS bundles yang memicu hydration mismatch
    if (process.env.NODE_ENV === "development") {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const reg of registrations) {
          reg.unregister();
        }
      });
      if ("caches" in window) {
        caches.keys().then((keys) => {
          for (const key of keys) {
            caches.delete(key);
          }
        });
      }
      return;
    }

    // Registrasi Service Worker di mode produksi
    const registerSW = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });

        reg.onupdatefound = () => {
          const installingWorker = reg.installing;
          if (installingWorker) {
            installingWorker.onstatechange = () => {
              if (
                installingWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                console.info("[PWA] Service Worker versi baru telah siap.");
              }
            };
          }
        };
      } catch (err) {
        console.warn("[PWA] Registrasi Service Worker dibatalkan atau gagal:", err);
      }
    };

    if (document.readyState === "complete") {
      registerSW();
    } else {
      window.addEventListener("load", registerSW);
      return () => window.removeEventListener("load", registerSW);
    }
  }, []);

  return null;
}
