"use client";

/**
 * File ini dibuat untuk: Menyediakan komponen ikon animasi SVG/CSS murni dan popup status reusable untuk feedback berhasil/gagal.
 * Hubungan modul: Digunakan pada alur LoginForm, CheckoutModal, ReceiptModal (ikon selebrasi), MenuManager, dan RekapView di atas komponen Modal.
 */

import { useEffect } from "react";
import Modal from "@/components/ui/modal";

const SPARKLE_PARTICLES = [
  { tx: "-38px", ty: "-28px", size: "w-1.5 h-1.5", color: "bg-[#DEB887]" },
  { tx: "40px", ty: "-26px", size: "w-2 h-2", color: "bg-emerald-500" },
  { tx: "44px", ty: "18px", size: "w-1.5 h-1.5", color: "bg-[#8B5E34]" },
  { tx: "-42px", ty: "20px", size: "w-1.5 h-1.5", color: "bg-amber-500" },
  { tx: "0px", ty: "-44px", size: "w-1.5 h-1.5", color: "bg-[#DEB887]" },
  { tx: "22px", ty: "38px", size: "w-1 h-1", color: "bg-emerald-600" },
  { tx: "-22px", ty: "38px", size: "w-1 h-1", color: "bg-[#8B5E34]" },
];

/**
 * Pure SVG + CSS animated status badge (Success Checkmark / Error Cross).
 * Digunakan oleh StatusFeedbackModal dan selebrasi struk ReceiptModal.
 */
export function StatusAnimatedIcon({ type = "success", size = "md" }) {
  const isSuccess = type === "success";
  const boxSize = size === "sm" ? "w-14 h-14" : "w-20 h-20";
  const svgSize = size === "sm" ? "w-14 h-14" : "w-20 h-20";
  const ringBg = isSuccess
    ? "bg-emerald-500/15 border-2 border-[#DEB887]/70"
    : "bg-rose-500/15 border-2 border-rose-400/70";
  const badgeBg = isSuccess
    ? "bg-gradient-to-br from-emerald-50 via-[#FAF6F0] to-[#DEB887]/35 shadow-inner"
    : "bg-gradient-to-br from-rose-50 to-rose-100/70 shadow-inner";

  return (
    <div className={`relative ${boxSize} mx-auto flex items-center justify-center shrink-0`}>
      {/* Soft Expanding Ring Pulse */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-full ${ringBg} ${
          isSuccess ? "status-ring-pulse-success" : "status-ring-pulse-error"
        }`}
      />

      {/* Subtle Micro-Sparkles (Success only) */}
      {isSuccess &&
        SPARKLE_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className={`status-sparkle ${p.size} ${p.color}`}
            style={{ "--tx": p.tx, "--ty": p.ty }}
          />
        ))}

      {/* Inner Circular Backdrop + Animated Stroke SVG */}
      <div className={`relative z-10 w-full h-full rounded-full flex items-center justify-center ${badgeBg}`}>
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={svgSize}
          aria-hidden="true"
        >
          {/* Outer Circle Stroke */}
          <circle
            cx="32"
            cy="32"
            r="28"
            stroke={isSuccess ? "#10B981" : "#E11D48"}
            strokeWidth="3.5"
            strokeLinecap="round"
            transform="rotate(-90 32 32)"
            className="status-svg-circle"
          />

          {isSuccess ? (
            <path
              d="M20 33.5 L28.5 42 L45 24"
              stroke="#059669"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="status-svg-check"
            />
          ) : (
            <>
              <path
                d="M23 23 L41 41"
                stroke="#E11D48"
                strokeWidth="4"
                strokeLinecap="round"
                className="status-svg-cross-1"
              />
              <path
                d="M41 23 L23 41"
                stroke="#E11D48"
                strokeWidth="4"
                strokeLinecap="round"
                className="status-svg-cross-2"
              />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

/**
 * Reusable Viewport-Centered Status Feedback Modal (Success / Error).
 */
export default function StatusFeedbackModal({
  isOpen = false,
  type = "success",
  title,
  description,
  meta,
  onClose,
  autoCloseMs,
  actionLabel,
}) {
  useEffect(() => {
    if (!isOpen || !autoCloseMs || !onClose) return;
    const timer = setTimeout(() => {
      onClose();
    }, autoCloseMs);
    return () => clearTimeout(timer);
  }, [isOpen, autoCloseMs, onClose]);

  if (!isOpen) return null;

  const isSuccess = type === "success";
  const resolvedActionLabel = actionLabel || (!autoCloseMs && onClose ? "Tutup" : null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      zIndex="z-[70]"
      backdropClassName="bg-[#2C1D11]/45 backdrop-blur-sm"
      ariaLabelledBy="status-feedback-title"
      ariaDescribedBy={description ? "status-feedback-desc" : undefined}
    >
      <div
        className={`relative w-full max-w-sm rounded-2xl bg-white/98 backdrop-blur-2xl border shadow-2xl p-6 text-center text-[#2C1D11] overflow-hidden ${
          isSuccess
            ? "border-[#DEB887] border-t-4 border-t-[#8B5E34] animate-modal-card"
            : "border-rose-300 border-t-4 border-t-rose-600 animate-error-shake"
        }`}
      >
        {/* Animated Icon */}
        <div className="mb-4">
          <StatusAnimatedIcon type={type} size="md" />
        </div>

        {/* Status Pill */}
        <div className="mb-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
              isSuccess
                ? "bg-[#FAF6F0] text-[#8B5E34] border-[#DEB887]"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isSuccess ? "bg-emerald-600" : "bg-rose-600"
              }`}
            />
            {isSuccess ? "Berhasil" : "Perhatian"}
          </span>
        </div>

        {/* Title */}
        <h3
          id="status-feedback-title"
          className="text-base sm:text-lg font-extrabold text-[#2C1D11] tracking-tight"
        >
          {title}
        </h3>

        {/* Description */}
        {description && (
          <p
            id="status-feedback-desc"
            className="mt-1.5 text-xs sm:text-sm text-[#6B4F35] leading-relaxed"
          >
            {description}
          </p>
        )}

        {/* Optional Meta Info */}
        {meta && (
          <div
            className={`mt-4 rounded-xl px-3.5 py-2.5 border text-xs tabular-nums ${
              isSuccess
                ? "bg-[#FAF6F0] border-[#DEB887]/60 text-[#3B2616]"
                : "bg-rose-50/70 border-rose-200 text-rose-900"
            }`}
          >
            {Array.isArray(meta) ? (
              <div className="space-y-1">
                {meta.map((row, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2">
                    <span className="text-[#6B4F35]">{row.label}</span>
                    <span className="font-mono font-bold tabular-nums text-[#2C1D11]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <span className="font-mono font-bold tabular-nums">{meta}</span>
            )}
          </div>
        )}

        {/* Optional Action Button */}
        {resolvedActionLabel && onClose && (
          <button
            type="button"
            onClick={onClose}
            className={`mt-5 w-full py-2.5 px-4 rounded-xl font-bold text-xs shadow-sm transition-all active:scale-[0.98] cursor-pointer ${
              isSuccess
                ? "bg-[#8B5E34] hover:bg-[#6F4824] text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white"
            }`}
          >
            {resolvedActionLabel}
          </button>
        )}

        {/* Subtle Auto-Close Progress Strip */}
        {autoCloseMs && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-[#FAF6F0]">
            <div
              className={`h-full animate-progress-shrink ${
                isSuccess ? "bg-gradient-to-r from-[#DEB887] to-[#8B5E34]" : "bg-rose-500"
              }`}
              style={{ animationDuration: `${autoCloseMs}ms` }}
            />
          </div>
        )}
      </div>
    </Modal>
  );
}
