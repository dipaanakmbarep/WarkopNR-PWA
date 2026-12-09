"use client";

/**
 * File ini dibuat untuk: Menyediakan formulir masuk (email & password) dengan umpan balik popup animasi sukses/gagal.
 * Hubungan modul: Dirender oleh src/app/login/page.js, memanggil Server Action loginAction (src/app/actions/auth.js), dan memakai StatusFeedbackModal.
 */

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import AppLogo from "@/components/ui/app-logo";
import StatusFeedbackModal from "@/components/ui/status-feedback-modal";

/**
 * Komponen formulir autentikasi pengguna dengan tampilan status koneksi database serta redirect berbasis peran.
 * @returns {JSX.Element} Kartu form login dan modal feedback animasi.
 */
export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inactiveParam = searchParams.get("error") === "inactive";
  const unauthorizedParam = searchParams.get("error") === "unauthorized";
  const offlineConnectionParam = searchParams.get("connection") === "offline";
  const [showPassword, setShowPassword] = useState(false);
  const [dismissedErrorKey, setDismissedErrorKey] = useState(null);
  const [dismissedSuccessTs, setDismissedSuccessTs] = useState(null);
  const handledSuccessTsRef = useRef(null);

  const [state, formAction, isPending] = useActionState(loginAction, null);

  let queryErrorMessage = null;
  if (inactiveParam) {
    queryErrorMessage = "Sesi Anda berakhir atau akun Anda telah dinonaktifkan. Hubungi Owner.";
  } else if (unauthorizedParam) {
    queryErrorMessage = "Akun Anda tidak memiliki profil yang terdaftar. Hubungi Owner.";
  }

  const displayError = state?.error || queryErrorMessage;
  const isDbConnectionError =
    typeof state?.error === "string" && state.error.includes("Server database tidak dapat dijangkau");
  const showOfflineBanner = offlineConnectionParam && !isDbConnectionError;

  const currentErrorKey = state?.error
    ? `action:${state.timestamp || ""}:${state.error}`
    : queryErrorMessage
    ? `query:${queryErrorMessage}`
    : null;
  const isErrorModalOpen = Boolean(currentErrorKey && dismissedErrorKey !== currentErrorKey);
  const isLoginSuccess = Boolean(state?.success === true && state?.redirectTo);
  const isSuccessModalOpen = Boolean(isLoginSuccess && dismissedSuccessTs !== state?.timestamp);
  const isFormLocked = isPending || isLoginSuccess;

  // Pastikan kunci scroll body tidak tersisa dari portal modal sebelumnya saat berada di /login
  useEffect(() => {
    document.body.style.overflow = "";
  }, []);

  // Navigasi hanya jika loginAction benar-benar mengembalikan success === true
  useEffect(() => {
    if (state?.success !== true || !state?.redirectTo) return;
    if (handledSuccessTsRef.current === state.timestamp) return;

    const timer = setTimeout(() => {
      handledSuccessTsRef.current = state.timestamp;
      setDismissedSuccessTs(state.timestamp);
      router.replace(state.redirectTo);
    }, 750);
    return () => clearTimeout(timer);
  }, [state, router]);

  return (
    <>
      <div
        className="glass-modal w-full max-w-md rounded-2xl p-7 sm:p-9 relative z-10 shadow-2xl border border-[#DEB887] border-t-4 border-t-[#8B5E34] bg-white/95 backdrop-blur-2xl text-[#2C1D11] animate-card-swipe"
        style={{ "--stagger-index": 0 }}
      >
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="p-1 rounded-2xl bg-gradient-to-br from-[#FAF6F0] to-[#DEB887]/40 ring-4 ring-[#DEB887]/65 ring-offset-2 ring-offset-white shadow-lg shadow-[#8B5E34]/20 mb-4">
            <AppLogo size={68} priority={true} className="border-0 shadow-none" />
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase mb-2.5 bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/70 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#8B5E34] animate-pulse" />
            Point of Sale &amp; Manajemen Warkop
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2C1D11] tracking-tight">
            Warkop <span className="text-[#8B5E34]">NR</span>
          </h1>
          <p className="text-[#6B4F35] text-xs sm:text-sm mt-1.5 max-w-xs leading-relaxed">
            Masuk ke sistem kasir &amp; manajemen operasional harian
          </p>
        </div>

        {/* Offline / Database Unreachable Banner */}
        {showOfflineBanner && (
          <div
            role="status"
            className="mb-5 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887] text-[#5C3C1D] text-xs flex items-start gap-2.5 animate-in"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 text-[#8B5E34] shrink-0 mt-0.5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <div className="leading-relaxed">
              <p className="font-bold text-[#3B2616]">Koneksi Server Database Terputus</p>
              <p className="mt-0.5 text-[#6B4F35]">
                Server database tidak dapat dijangkau. Pastikan Docker/Supabase lokal aktif atau gunakan mode Supabase Cloud.
              </p>
            </div>
          </div>
        )}

        {/* Error Alert Box */}
        {displayError && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 text-rose-500 shrink-0 mt-0.5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span className="leading-relaxed font-medium">{displayError}</span>
          </div>
        )}

        {/* Login Form */}
        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[#3B2616] mb-1.5 ml-1">
              Email
            </label>
            <div className="relative">
              <input
                id="login-email"
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="nama@warkopnr.com"
                disabled={isFormLocked}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#DEB887]/75 text-[#2C1D11] placeholder:text-[#9A7D60] text-sm input-focus-glow disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-[#3B2616] mb-1.5 ml-1">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                disabled={isFormLocked}
                className="w-full px-4 py-2.5 pr-11 rounded-xl bg-white border border-[#DEB887]/75 text-[#2C1D11] placeholder:text-[#9A7D60] text-sm input-focus-glow disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A7D60] hover:text-[#2C1D11] transition-colors p-1 cursor-pointer"
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isFormLocked}
            className="w-full py-3 px-4 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] hover:-translate-y-0.5 text-white font-bold text-sm shadow-md shadow-[#8B5E34]/25 hover:shadow-lg hover:shadow-[#8B5E34]/30 transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none mt-2 flex items-center justify-center gap-2 cursor-pointer btn-sheen"
          >
            {isPending ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Memproses...</span>
              </>
            ) : isLoginSuccess ? (
              <span>Berhasil Masuk...</span>
            ) : (
              <span>Masuk ke Sistem</span>
            )}
          </button>
        </form>

        {/* Subtle Footer Caption */}
        <div className="mt-6 pt-4 border-t border-[#DEB887]/35 text-center text-[11px] text-[#9A7D60] font-medium">
          Warkop NR &bull; Sistem Operasional Internal
        </div>
      </div>

      {/* Modal Feedback Status Login (Gagal / Berhasil) */}
      <StatusFeedbackModal
        isOpen={isSuccessModalOpen}
        type="success"
        title="Login Berhasil"
        description={
          state?.role === "kasir"
            ? "Mengalihkan ke Halaman POS..."
            : "Mengalihkan ke Dashboard..."
        }
        meta={state?.displayName ? `Selamat datang, ${state.displayName}` : undefined}
        autoCloseMs={750}
      />

      <StatusFeedbackModal
        isOpen={!isLoginSuccess && isErrorModalOpen}
        type="error"
        title="Login Gagal"
        description={displayError}
        actionLabel="Coba Lagi"
        onClose={() => setDismissedErrorKey(currentErrorKey)}
      />
    </>
  );
}

