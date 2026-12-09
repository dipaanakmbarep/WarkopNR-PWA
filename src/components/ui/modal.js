"use client";

/**
 * File ini dibuat untuk: Menyediakan komponen wrapper Modal berbasis React Portal agar selalu terpusat di tengah viewport.
 * Hubungan modul: Menjadi fondasi seluruh dialog modal aplikasi (StatusFeedbackModal, HelpGuideModal, CheckoutModal, ReceiptModal, MenuFormModal, dll.).
 */

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

/**
 * Komponen dasar Modal menggunakan React Portal ke document.body agar bebas bug containing block akibat transform/backdrop-filter.
 * Mengunci scroll body saat terbuka dan mendukung penutupan dengan tombol Escape maupun klik backdrop.
 * @param {object} props Konfigurasi keterbukaan modal, z-index, backdrop, dan aksesibilitas ARIA.
 * @returns {JSX.Element|null} Portal dialog di document.body atau null saat belum terhidrasi/tertutup.
 */
export default function Modal({
  isOpen = true,
  onClose,
  children,
  zIndex = "z-50",
  backdropClassName = "bg-black/50 backdrop-blur-sm",
  className = "",
  ariaLabelledBy,
  ariaDescribedBy,
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Lock scroll document.body saat modal aktif
  useEffect(() => {
    if (!isOpen || !isClient) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, isClient]);

  // Tutup dengan tombol Escape
  useEffect(() => {
    if (!isOpen || !isClient || !onClose) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isClient, onClose]);

  if (!isOpen || !isClient) return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndex} flex items-center justify-center p-4 ${backdropClassName} animate-backdrop-in ${className}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      {children}
    </div>,
    document.body
  );
}
