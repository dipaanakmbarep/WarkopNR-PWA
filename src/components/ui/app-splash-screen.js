"use client";

/**
 * File ini dibuat untuk: Menampilkan Splash Screen animasi SVG + CSS bertema kedai kopi klasik paling awal di level global pada pembukaan awal tiap tab/sesi untuk semua rute (belum maupun sudah login).
 * Hubungan modul: Dipasang di RootLayout (src/app/layout.js), memakai token animasi `.splash-*` pada globals.css, dan direset saat logout di LogoutButton & MobileBottomNav.
 */

import { useCallback, useEffect, useRef, useState } from "react";

const SPLASH_STORAGE_KEY = "warkopnr_app_splash_done";
const SPLASH_VISIBLE_MS = 2600;
const SPLASH_EXIT_MS = 450;
const SPLASH_SKIP_EXIT_MS = 220;

/**
 * Menandai di sessionStorage tab aktif bahwa splash screen pembuka sudah selesai atau dilewati.
 */
function markSplashDone() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
  } catch {
    // Abaikan jika sessionStorage dibatasi mode privat peramban
  }
}

/**
 * Memulihkan scroll body agar halaman di bawah overlay splash kembali dapat digulir normal.
 */
function unlockBodyScroll() {
  if (typeof document !== "undefined" && document.body) {
    document.body.style.overflow = "";
  }
}

/**
 * Komponen Global App Splash Screen (Pure SVG + CSS Keyframes) sebagai gerbang pembuka awal aplikasi.
 * Muncul pertama kali saat web dibuka di tab baru pada rute mana pun (/login maupun /, /pos, /menu, /rekap, /transaksi),
 * mengunci interaksi & scroll lapisan bawah selama tampil, lalu langsung unmount setelah selesai/dilewati.
 * @returns {JSX.Element|null} Overlay splash screen penuh layar atau null setelah selesai.
 */
export default function AppSplashScreen() {
  // Phase: "visible" (identik SSR & mount awal agar bebas kilasan & bebas hydration mismatch) -> "exiting" -> "done"
  const [phase, setPhase] = useState("visible");
  const visibleTimerRef = useRef(null);
  const exitTimerRef = useRef(null);
  const rafRef = useRef(null);
  const splashRef = useRef(null);

  // Bersihkan seluruh timer dan animation frame yang tertunda saat unmount atau skip
  const clearAllTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (visibleTimerRef.current !== null) {
      clearTimeout(visibleTimerRef.current);
      visibleTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  // Lewati splash lebih cepat saat tombol "Lewati" ditekan lalu langsung unmount setelah transisi keluar
  const handleSkip = useCallback(() => {
    clearAllTimers();
    markSplashDone();
    unlockBodyScroll();
    setPhase("exiting");
    exitTimerRef.current = setTimeout(() => {
      setPhase("done");
    }, SPLASH_SKIP_EXIT_MS);
  }, [clearAllTimers]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Hormati preferensi aksesibilitas prefers-reduced-motion
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let alreadyShown = false;
    try {
      alreadyShown = window.sessionStorage.getItem(SPLASH_STORAGE_KEY) === "1";
    } catch {
      alreadyShown = false;
    }

    // Jika reduced-motion aktif atau splash sudah tampil pada tab sesi ini, langsung tutup via rAF
    if (prefersReducedMotion || alreadyShown) {
      rafRef.current = window.requestAnimationFrame(() => {
        setPhase("done");
      });
      return () => {
        clearAllTimers();
      };
    }

    // 2. Kunci scroll body dan blokir kebocoran tombol keyboard ke elemen di bawah splash selama tampil
    if (typeof document !== "undefined" && document.body) {
      document.body.style.overflow = "hidden";
    }

    const handleKeyDown = (event) => {
      const targetInsideSplash =
        splashRef.current && event.target instanceof Node && splashRef.current.contains(event.target);

      // Izinkan aktivasi tombol di dalam splash (mis. tombol "Lewati"), cegah Enter/Space/Tab bocor ke bawah
      if (targetInsideSplash && (event.key === "Enter" || event.key === " ")) {
        return;
      }
      if (event.key === "Enter" || event.key === " " || event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);

    // 3. Jalankan durasi penuh splash (~2.6 detik), lalu simpan status, buka kunci, dan unmount mulus
    visibleTimerRef.current = setTimeout(() => {
      markSplashDone();
      unlockBodyScroll();
      window.removeEventListener("keydown", handleKeyDown, true);
      setPhase("exiting");
      exitTimerRef.current = setTimeout(() => {
        setPhase("done");
      }, SPLASH_EXIT_MS);
    }, SPLASH_VISIBLE_MS);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      clearAllTimers();
      unlockBodyScroll();
    };
  }, [clearAllTimers]);

  // Unmount total dari DOM setelah splash selesai agar tidak menghalangi interaksi halaman
  if (phase === "done") {
    return null;
  }

  const isExiting = phase === "exiting";

  return (
    <div
      ref={splashRef}
      data-testid="global-splash-screen"
      role="status"
      aria-live="polite"
      aria-label="Memuat Warkop Nikmat Rasa"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center px-6 overflow-hidden select-none bg-[#FAF6F0] bg-gradient-to-br from-[#FAF6F0] via-[#F4E6D3] to-[#EAD1B0] text-[#2C1A0E] ${
        isExiting ? "splash-exit-out pointer-events-none" : "pointer-events-auto"
      }`}
    >
      {/* Ambient Rotating Rings & Decorative Coffee Beans Background */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
        <div className="w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] rounded-full border border-[#DEB887]/55 border-dashed splash-ring-spin" />
        <div className="absolute w-[240px] h-[240px] sm:w-[310px] sm:h-[310px] rounded-full border border-[#8B5E34]/20 splash-ring-spin-reverse" />
        <div className="absolute w-[420px] h-[420px] rounded-full bg-[#DEB887]/25 blur-3xl" />

        {/* Ambient Floating Coffee Bean Silhouettes */}
        <svg
          viewBox="0 0 32 32"
          className="absolute top-[18%] left-[16%] sm:left-[24%] w-7 h-7 text-[#8B5E34]/20 splash-bean-float"
          fill="currentColor"
        >
          <ellipse cx="16" cy="16" rx="10" ry="13" transform="rotate(-24 16 16)" />
          <path d="M12 6c2 5 2 15 6 20" stroke="#FAF6F0" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>

        <svg
          viewBox="0 0 32 32"
          className="absolute bottom-[20%] right-[16%] sm:right-[24%] w-8 h-8 text-[#8B5E34]/20 splash-bean-float"
          style={{ animationDelay: "400ms" }}
          fill="currentColor"
        >
          <ellipse cx="16" cy="16" rx="10" ry="13" transform="rotate(28 16 16)" />
          <path d="M12 6c2 5 2 15 6 20" stroke="#FAF6F0" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </div>

      {/* Main Coffee Cup Illustration & Brand Typography */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
        {/* Artisan Coffee Cup SVG */}
        <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center mb-4">
          {/* Subtle Warm Sparkle Glints */}
          <span className="absolute top-6 right-5 w-2 h-2 rounded-full bg-[#DEB887] splash-glint" />
          <span
            className="absolute bottom-10 left-5 w-1.5 h-1.5 rounded-full bg-[#8B5E34]/75 splash-glint"
            style={{ animationDelay: "380ms" }}
          />

          <svg
            viewBox="0 0 160 160"
            className="w-full h-full drop-shadow-[0_12px_20px_rgba(44,26,14,0.14)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              {/* Clip interior cangkir untuk gelombang cairan kopi hangat */}
              <clipPath id="splash-cup-interior">
                <path d="M40 66 H112 V88 C112 108 96 121 76 121 C56 121 40 108 40 88 Z" />
              </clipPath>
              <linearGradient id="splash-coffee-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A67645" />
                <stop offset="45%" stopColor="#8B5E34" />
                <stop offset="100%" stopColor="#2C1A0E" />
              </linearGradient>
            </defs>

            {/* 3 Kepulan Uap Panas Organik (Staggered Steam) */}
            <path
              d="M58 54 C54 44, 63 36, 57 25"
              stroke="#8B5E34"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="splash-steam-1"
            />
            <path
              d="M76 52 C71 40, 82 31, 76 18"
              stroke="#A67645"
              strokeWidth="3"
              strokeLinecap="round"
              className="splash-steam-2"
            />
            <path
              d="M94 54 C90 44, 98 35, 93 24"
              stroke="#8B5E34"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="splash-steam-3"
            />

            {/* Gelombang Cairan Kopi Hangat di Dalam Cangkir */}
            <g clipPath="url(#splash-cup-interior)">
              <g className="splash-liquid-rise">
                <path
                  d="M16 74 Q32 68 48 74 T80 74 T112 74 T144 74 V136 H16 Z"
                  fill="url(#splash-coffee-grad)"
                  className="splash-wave-drift"
                />
                {/* Lapisan Crema Kopi Klasik */}
                <path
                  d="M16 74 Q32 69 48 74 T80 74 T112 74 T144 74 V79 Q128 74 112 79 T80 79 T48 79 T16 79 Z"
                  fill="#DEB887"
                  fillOpacity="0.85"
                  className="splash-wave-drift"
                />
              </g>
            </g>

            {/* Kontur Bodi Cangkir (Stroke Draw Animation) */}
            <path
              d="M38 64 H114 V88 C114 110 97 124 76 124 C55 124 38 110 38 88 Z"
              stroke="#2C1A0E"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="splash-cup-stroke"
            />

            {/* Gagang Cangkir */}
            <path
              d="M114 72 H122 C131 72 136 79 136 88 C136 97 130 104 121 104 H111"
              stroke="#2C1A0E"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="splash-cup-stroke"
              style={{ animationDelay: "160ms" }}
            />

            {/* Piring Alas / Saucer */}
            <path
              d="M26 128 C44 136 108 136 126 128"
              stroke="#8B5E34"
              strokeWidth="4"
              strokeLinecap="round"
              className="splash-cup-stroke"
              style={{ animationDelay: "240ms" }}
            />
          </svg>
        </div>

        {/* Brand Title & Subtitle */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-white/80 border border-[#DEB887] text-[10px] font-bold uppercase tracking-widest text-[#8B5E34] shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8B5E34] animate-pulse" />
            Coffeehouse POS
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-[#2C1A0E] splash-title-reveal">
            WARKOP NIKMAT RASA
          </h2>

          <p className="text-xs sm:text-sm text-[#6B4F35] font-medium">
            Digital Point of Sale &amp; Manajemen Kasir
          </p>
        </div>

        {/* Minimalist Progress Indicator */}
        <div className="mt-6 w-48 sm:w-56 h-1.5 rounded-full bg-white/75 border border-[#DEB887]/60 overflow-hidden shadow-inner">
          <div className="h-full rounded-full bg-gradient-to-r from-[#DEB887] via-[#8B5E34] to-[#2C1A0E] splash-progress-bar" />
        </div>
      </div>

      {/* Tombol Lewati Ringan di Pojok Bawah */}
      <button
        type="button"
        onClick={handleSkip}
        className="mt-8 px-4 py-1.5 rounded-full bg-white/80 hover:bg-white border border-[#DEB887] text-[11px] font-bold text-[#6B4F35] hover:text-[#2C1A0E] shadow-xs transition-all cursor-pointer active:scale-95"
      >
        Lewati
      </button>
    </div>
  );
}
