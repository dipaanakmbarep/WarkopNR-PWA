"use client";

/**
 * File ini dibuat untuk: Menyediakan Context dan komponen Toast notifikasi mengambang untuk aksi cepat tanpa memblokir layar.
 * Hubungan modul: Membungkus aplikasi di DashboardShell dan dipanggil melalui hook useToast() di POSLayout, MenuManager, dan RekapView.
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const ToastContext = createContext({
  showToast: () => {},
});

const TYPE_STYLES = {
  success: {
    border: "border-[#DEB887]",
    iconBg: "bg-[#FAF6F0] text-[#8B5E34] border-[#DEB887]",
    titleColor: "text-[#2C1D11]",
  },
  info: {
    border: "border-[#DEB887]",
    iconBg: "bg-amber-50 text-amber-800 border-amber-300",
    titleColor: "text-[#2C1D11]",
  },
  warning: {
    border: "border-amber-400",
    iconBg: "bg-amber-100 text-amber-800 border-amber-300",
    titleColor: "text-amber-950",
  },
  error: {
    border: "border-rose-300",
    iconBg: "bg-rose-50 text-rose-600 border-rose-200",
    titleColor: "text-rose-900",
  },
};

/**
 * Provider React Context yang mengelola daftar notifikasi toast aktif (maks 4 sekaligus) beserta auto-dismiss timer.
 * @param {{ children: React.ReactNode }} props Subtree komponen yang menerima akses showToast.
 * @returns {JSX.Element} Context Provider beserta kontainer floating toast di kanan atas layar.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "success", duration = 3000) => {
      if (!message) return;
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Floating Toast Container */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="true"
          className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none print:hidden"
        >
          {toasts.map((toast) => {
            const style = TYPE_STYLES[toast.type] || TYPE_STYLES.success;
            return (
              <div
                key={toast.id}
                role="status"
                className={`pointer-events-auto glass-toast px-3.5 py-2.5 border ${style.border} flex items-center justify-between gap-2.5 animate-toast-in`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${style.iconBg}`}
                  >
                    {toast.type === "error" || toast.type === "warning" ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 9v2m0 4h.01M12 3a9 9 0 110 18 9 9 0 010-18z" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                  <p className={`text-xs font-semibold leading-snug break-words ${style.titleColor}`}>
                    {toast.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="text-[#9A7D60] hover:text-[#2C1D11] text-xs font-bold shrink-0 cursor-pointer p-0.5"
                  aria-label="Tutup notifikasi"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

/**
 * Hook helper untuk memanggil fungsi showToast(message, type, duration) di komponen client mana pun.
 * @returns {{ showToast: (message: string, type?: string, duration?: number) => void }}
 */
export function useToast() {
  return useContext(ToastContext);
}
