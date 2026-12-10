/**
 * Warkop NR POS - Service Worker (PWA Offline First)
 * Versi Cache: warkopnr-v5
 * 
 * ATURAN KEAMANAN DAN KEBIJAKAN CACHE MUTLAK (PHASE 4.3.2):
 * 1. DILARANG meng-cache respons HTML navigasi terautentikasi (/pos, /, dsb).
 * 2. DILARANG meng-cache Next.js RSC / Flight payload (_rsc, header RSC).
 * 3. DILARANG meng-cache respons autentikasi, cookie, profil kasir, atau transaksi.
 * 4. DILARANG meng-cache mutasi HTTP (POST, PUT, DELETE, Server Actions).
 * 5. HANYA meng-cache aset statis publik: /_next/static/*, font, icon, /manifest.json, /offline.html.
 * 6. Jika navigasi offline gagal, fallback secara aman ke /offline.html murni tanpa data sesi.
 * 7. Bersihkan seluruh cache lama (termasuk warkopnr-shell-* dan v1/v2) pada event activate.
 */

const CACHE_VERSION = "warkopnr-v5";
const STATIC_CACHE = `warkopnr-static-${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  "/offline.html",
  "/manifest.json",
  "/favicon.ico",
  "/images/LogoNR.jpg",
];

// 1. Install Event: Precache aset statis publik esensial
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// 2. Activate Event: Bersihkan SELURUH cache versi lama (termasuk cache shell v1)
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        return Promise.all(
          keys.map((key) => {
            if (key !== STATIC_CACHE) {
              return caches.delete(key);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// 3. Fetch Event: Intersepsi jaringan dengan strict security boundaries
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // ATURAN 1: Hanya tangani HTTP GET
  if (req.method !== "GET") {
    return;
  }

  const url = new URL(req.url);

  // ATURAN 2: Batasi hanya pada same-origin
  if (url.origin !== self.location.origin) {
    return;
  }

  // ATURAN 3: Jangan pernah sentuh endpoint autentikasi, login, atau API
  if (
    url.pathname.startsWith("/login") ||
    url.pathname.includes("/auth") ||
    url.pathname.includes("/api/")
  ) {
    return;
  }

  // ATURAN 4: DILARANG meng-cache Next.js RSC / Flight payload (membawa data sesi/props dinamis)
  const isRSC =
    url.searchParams.has("_rsc") ||
    req.headers.get("RSC") === "1" ||
    url.pathname.endsWith(".rsc");

  if (isRSC) {
    return; // Serahkan langsung ke jaringan tanpa intervensi cache
  }

  // SKENARIO A: Permintaan Navigasi Dokumen HTML (App Shell /pos, login, dsb.)
  // KEBIJAKAN: Network-Only dengan Offline Fallback aman ke /offline.html
  // DILARANG MENYIMPAN HTML /pos KE DALAM CACHE STORAGE!
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        // Saat offline, layani halaman statis offline.html (tanpa sesi/data kasir)
        const offlinePage = await caches.match("/offline.html");
        if (offlinePage) {
          return offlinePage;
        }
        return new Response("Koneksi internet terputus.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      })
    );
    return;
  }

  // SKENARIO B: Aset Statis Publik & Bundel Build Next.js (_next/static/*, fonts, icons)
  // KEBIJAKAN: CacheFirst untuk aset statis berekstensi aman dan ber-content-hash
  const isSafeStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    PRECACHE_ASSETS.includes(url.pathname) ||
    url.pathname.match(/\.(?:js|css|svg|png|jpg|jpeg|webp|woff2|ico)$/);

  if (isSafeStaticAsset) {
    // Pada lingkungan localhost / development, utamakan network fresh untuk mencegah caching stale Next.js chunks
    const isLocalhost = self.location.hostname === "localhost" || self.location.hostname === "127.0.0.1";
    if (isLocalhost) {
      event.respondWith(
        fetch(req).catch(() => caches.match(req))
      );
      return;
    }

    event.respondWith(
      caches.match(req).then((cachedRes) => {
        if (cachedRes) {
          return cachedRes;
        }

        return fetch(req)
          .then((networkRes) => {
            if (networkRes.status === 200) {
              const resClone = networkRes.clone();
              caches.open(STATIC_CACHE).then((cache) => {
                cache.put(req, resClone);
              });
            }
            return networkRes;
          })
          .catch(() => {
            return new Response("", { status: 408 });
          });
      })
    );
    return;
  }
});

// 4. Background Sync Event (Web Background Sync API)
// Memberi sinyal ke klien window yang aktif untuk memproses antrean transaksi offline
self.addEventListener("sync", (event) => {
  if (event.tag === "pos-sync-queue" || event.tag === "sync-pos-transactions") {
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
        for (const client of clients) {
          client.postMessage({ type: "TRIGGER_BACKGROUND_SYNC" });
        }
      })
    );
  }
});
