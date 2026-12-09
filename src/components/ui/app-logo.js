/**
 * File ini dibuat untuk: Menampilkan logo resmi Warkop NR (LogoNR.jpg) dengan bingkai Coklat Klasik yang konsisten antara SSR dan CSR.
 * Hubungan modul: Digunakan oleh LoginForm, AppHeader, AppSidebar, dan MobileDrawer.
 */

import Image from "next/image";

/**
 * Komponen Logo Tunggal & Konsisten Warkop NR.
 * Menjamin keselarasan struktur DOM (outer container & inner img)
 * secara deterministik antara SSR (Server) dan CSR (Client Hydration).
 *
 * @param {Object} props
 * @param {number} [props.size=40] Ukuran logo dalam pixel (persegi)
 * @param {boolean} [props.priority=false] Apakah prioritas pemuatan diaktifkan (above the fold)
 * @param {string} [props.className=""] Kelas CSS tambahan untuk kontainer logo
 * @param {string} [props.alt="Logo Warkop NR"] Teks alternatif aksesibilitas
 */
export default function AppLogo({
  size = 40,
  priority = false,
  className = "",
  alt = "Logo Warkop NR",
}) {
  return (
    <div
      className={`relative rounded-2xl overflow-hidden shrink-0 shadow-xs border border-[#DEB887]/50 bg-[#FAF6F0] flex items-center justify-center ${className}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <Image
        src="/images/LogoNR.jpg"
        alt={alt}
        width={size}
        height={size}
        className="w-full h-full object-cover"
        priority={priority}
      />
    </div>
  );
}

