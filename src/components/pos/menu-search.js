"use client";

/**
 * File ini dibuat untuk: Menyediakan bilah pencarian nama/deskripsi menu, filter ketersediaan stok, dan pill 6 kategori resmi pada halaman POS.
 * Hubungan modul: Dirender oleh POSLayout dan membaca daftar kategori dari POS_CATEGORIES (src/lib/constants/categories.js).
 */

import { POS_CATEGORIES } from "@/lib/constants/categories";

/**
 * Komponen bilah kontrol filter katalog menu di bagian atas terminal POS.
 * @param {object} props Query pencarian, filter stok, filter kategori aktif, serta callback pembaruannya.
 * @returns {JSX.Element} Kartu pencarian dan pill kategori POS.
 */
export default function MenuSearch({
  searchQuery,
  onSearchChange,
  stockFilter,
  onFilterChange,
  categoryFilter = "all",
  onCategoryChange,
  totalMenusCount,
  filteredCount,
}) {
  return (
    <div
      className="bg-white/85 backdrop-blur-md rounded-2xl p-4 sm:p-5 mb-5 border border-[#DEB887]/50 shadow-md text-[#2C1D11] animate-card-swipe"
      style={{ "--stagger-index": 0 }}
    >
      {/* Row 1: Search Input & Stock Availability Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 mb-3.5">
        {/* Search Input */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9A7D60]">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari menu warkop (kopi, teh, mie, nasi, roti)..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] placeholder-[#9A7D60] text-xs focus:outline-none focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34] transition-all"
            aria-label="Cari menu"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#9A7D60] hover:text-[#2C1D11] cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Stock Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 shrink-0">
          <button
            type="button"
            onClick={() => onFilterChange("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              stockFilter === "all"
                ? "bg-[#8B5E34] text-white shadow-xs font-bold"
                : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/60"
            }`}
          >
            Semua ({totalMenusCount})
          </button>

          <button
            type="button"
            onClick={() => onFilterChange("in_stock")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              stockFilter === "in_stock"
                ? "bg-[#8B5E34] text-white shadow-xs font-bold"
                : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/60"
            }`}
          >
            Tersedia
          </button>

          <button
            type="button"
            onClick={() => onFilterChange("out_of_stock")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              stockFilter === "out_of_stock"
                ? "bg-[#8B5E34] text-white shadow-xs font-bold"
                : "bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/60"
            }`}
          >
            Habis
          </button>
        </div>
      </div>

      {/* Row 2: Category Filter Horizontal Pills */}
      <div className="pt-2.5 border-t border-[#DEB887]/30">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar scroll-smooth">
          <button
            type="button"
            onClick={() => onCategoryChange && onCategoryChange("all")}
            className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap transition-all cursor-pointer ${
              categoryFilter === "all"
                ? "bg-[#8B5E34] text-white font-bold shadow-sm shadow-[#8B5E34]/25 border border-[#8B5E34]"
                : "bg-[#FAF6F0] text-[#5C3C1D] font-semibold hover:text-[#2C1D11] hover:bg-[#DEB887]/25 border border-[#DEB887]/60"
            }`}
          >
            Semua Kategori
          </button>

          {POS_CATEGORIES.map((cat) => {
            const isSelected = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange && onCategoryChange(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#8B5E34] text-white font-bold shadow-sm shadow-[#8B5E34]/25 border border-[#8B5E34]"
                    : "bg-[#FAF6F0] text-[#5C3C1D] font-semibold hover:text-[#2C1D11] hover:bg-[#DEB887]/25 border border-[#DEB887]/60"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Info */}
      {(searchQuery || stockFilter !== "all" || categoryFilter !== "all") && (
        <div className="mt-2 pt-2 border-t border-[#DEB887]/30 flex items-center justify-between text-[11px] text-[#6B4F35] font-mono">
          <span>Filter aktif:</span>
          <span className="font-semibold text-[#8B5E34]">{filteredCount} menu ditampilkan</span>
        </div>
      )}
    </div>
  );
}
