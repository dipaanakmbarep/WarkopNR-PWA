"use client";

/**
 * File ini dibuat untuk: Menyediakan antarmuka penuh Kelola Menu Owner (pencarian, filter kategori/stok/status, stok +/- cepat, konfirmasi nonaktifkan, dan modal varian).
 * Hubungan modul: Dirender oleh src/app/(authenticated)/menu/page.js; memakai MenuFormModal, VariantManagerModal, StatusFeedbackModal, Toast, dan actions/menu.js.
 */

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { formatRupiah } from "@/lib/format";
import { POS_CATEGORIES, getMenuCategory } from "@/lib/constants/categories";
import { toggleMenuStatusAction, updateMenuStockAction } from "@/app/actions/menu";
import MenuFormModal from "./menu-form-modal";
import VariantManagerModal from "./variant-manager-modal";
import Modal from "@/components/ui/modal";
import StatusFeedbackModal from "@/components/ui/status-feedback-modal";
import { useToast } from "@/components/ui/toast";

/**
 * Komponen utama manajemen katalog menu Owner lengkap dengan statistik ringkas, filter, kartu katalog, dan aksi stok atomik.
 * @param {{ initialMenus: Array<object> }} props Daftar awal seluruh menu dan varian dari server.
 * @returns {JSX.Element} Halaman interaktif Kelola Menu.
 */
export default function MenuManager({ initialMenus = [] }) {
  const [menus, setMenus] = useState(initialMenus);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all"); // 'all' | 'in_stock' | 'out_of_stock'
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'active' | 'inactive'

  const [activeFormMenu, setActiveFormMenu] = useState(null); // null: add, object: edit
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [activeVariantMenu, setActiveVariantMenu] = useState(null);
  const [isVariantOpen, setIsVariantOpen] = useState(false);

  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [isUpdatingStockId, setIsUpdatingStockId] = useState(null);
  const [confirmDeactivateMenu, setConfirmDeactivateMenu] = useState(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [statusModal, setStatusModal] = useState(null);
  const feedbackTimerRef = useRef(null);
  const { showToast } = useToast();

  // Bersihkan timer banner feedback saat komponen unmount untuk mencegah memory leak
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const scheduleFeedbackClear = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setFeedbackMessage(null);
      feedbackTimerRef.current = null;
    }, 4000);
  }, []);

  // Summary counts
  const summary = useMemo(() => {
    let total = menus.length;
    let active = 0;
    let inactive = 0;
    let outOfStock = 0;

    for (const m of menus) {
      if (m.is_active) active++;
      else inactive++;

      if (Number(m.stock) <= 0) outOfStock++;
    }

    return { total, active, inactive, outOfStock };
  }, [menus]);

  // Filtered menus dengan normalisasi query di luar loop filter
  const filteredMenus = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return menus.filter((menu) => {
      // 1. Kategori
      if (categoryFilter !== "all") {
        const cat = getMenuCategory(menu);
        if (cat !== categoryFilter) return false;
      }

      // 2. Status Aktif
      if (statusFilter === "active" && !menu.is_active) return false;
      if (statusFilter === "inactive" && menu.is_active) return false;

      // 3. Stok
      if (stockFilter === "in_stock" && Number(menu.stock) <= 0) return false;
      if (stockFilter === "out_of_stock" && Number(menu.stock) > 0) return false;

      // 4. Pencarian teks
      if (!normalizedQuery) return true;
      const matchName = menu.name.toLowerCase().includes(normalizedQuery);
      const matchDesc = menu.description ? menu.description.toLowerCase().includes(normalizedQuery) : false;
      return matchName || matchDesc;
    });
  }, [menus, categoryFilter, statusFilter, stockFilter, searchQuery]);

  // Handler: Buka Modal Tambah Menu Baru
  const handleAddNewMenu = useCallback(() => {
    setActiveFormMenu(null);
    setIsFormOpen(true);
  }, []);

  // Handler: Buka Modal Edit Menu
  const handleEditMenu = useCallback((menu) => {
    setActiveFormMenu(menu);
    setIsFormOpen(true);
  }, []);

  // Handler: Buka Modal Kelola Varian
  const handleManageVariants = useCallback((menu) => {
    setActiveVariantMenu(menu);
    setIsVariantOpen(true);
  }, []);

  // Callback saat menu disimpan / diupdate dari modal form
  const handleMenuSaved = useCallback((savedMenu) => {
    const isExisting = menus.some((m) => m.id === savedMenu.id);
    setMenus((prev) => {
      const idx = prev.findIndex((m) => m.id === savedMenu.id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], ...savedMenu };
        return updated;
      }
      return [savedMenu, ...prev];
    });

    const msg = isExisting
      ? `Menu "${savedMenu.name}" berhasil diperbarui.`
      : `Menu "${savedMenu.name}" berhasil ditambahkan.`;
    setFeedbackMessage(msg);
    showToast(msg, "success");
    setStatusModal({
      type: "success",
      title: isExisting ? "Menu Diperbarui" : "Menu Ditambahkan",
      description: msg,
      meta: `${formatRupiah(savedMenu.price)} • Stok: ${savedMenu.stock} porsi`,
    });
    scheduleFeedbackClear();
  }, [menus, showToast, scheduleFeedbackClear]);

  // Callback saat varian diperbarui dari VariantManagerModal
  const handleVariantsUpdated = useCallback((menuId, updatedVariants) => {
    setMenus((prev) =>
      prev.map((m) => (m.id === menuId ? { ...m, menu_variants: updatedVariants } : m))
    );
  }, []);

  // Eksekusi mutasi toggle status aktif/nonaktif menu
  const executeToggleMenuStatus = useCallback(async (menu) => {
    setIsTogglingStatus(true);
    try {
      const res = await toggleMenuStatusAction(menu.id);
      if (!res.success) {
        showToast(res.error || "Gagal mengubah status menu.", "error");
        return;
      }

      setMenus((prev) =>
        prev.map((m) => (m.id === menu.id ? { ...m, is_active: res.is_active } : m))
      );

      const msg = `Menu "${menu.name}" berhasil ${res.is_active ? "diaktifkan" : "dinonaktifkan"}.`;
      setFeedbackMessage(msg);
      showToast(msg, res.is_active ? "success" : "info");
      setConfirmDeactivateMenu(null);
      scheduleFeedbackClear();
    } catch {
      showToast("Terjadi kesalahan jaringan saat mengubah status menu.", "error");
    } finally {
      setIsTogglingStatus(false);
    }
  }, [showToast, scheduleFeedbackClear]);

  // Handler: Toggle Status Aktif/Nonaktif Menu (Buka Modal Konfirmasi saat Nonaktifkan)
  const handleToggleMenuStatus = useCallback((menu) => {
    if (menu.is_active) {
      setConfirmDeactivateMenu(menu);
      return;
    }
    executeToggleMenuStatus(menu);
  }, [executeToggleMenuStatus]);

  // Handler: Cepat Tambah / Kurang Stok Menu (Atomic RPC admin_adjust_menu_stock)
  const handleQuickStock = useCallback(async (menu, delta) => {
    const currentStock = Number(menu.stock) || 0;
    if (currentStock + delta < 0) return;

    setIsUpdatingStockId(menu.id);
    try {
      const res = await updateMenuStockAction(menu.id, delta);
      if (res.success) {
        setMenus((prev) =>
          prev.map((m) => (m.id === menu.id ? { ...m, stock: res.stock } : m))
        );
      } else {
        showToast(res.error || "Gagal memperbarui stok.", "error");
      }
    } catch {
      showToast("Terjadi kesalahan jaringan saat update stok.", "error");
    } finally {
      setIsUpdatingStockId(null);
    }
  }, [showToast]);

  return (
    <div className="space-y-6 text-[#2C1D11]">
      {/* Top Banner & Header */}
      <div
        className="rounded-2xl p-5 border border-[#DEB887]/50 bg-white/85 backdrop-blur-md shadow-md flex flex-wrap items-center justify-between gap-4 animate-card-swipe"
        style={{ "--stagger-index": 0 }}
      >
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FAF6F0] text-[#6B4F35] border border-[#DEB887]/60">
              Owner Management
            </span>
            <span className="text-xs text-[#6B4F35] font-mono">
              Total {summary.total} Menu
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#2C1D11] tracking-tight">
            Kelola Menu &amp; Katalog POS
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4F35] mt-0.5">
            Atur data hidangan, harga resmi, ketersediaan stok, dan varian menu Warkop NR.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddNewMenu}
          className="py-2.5 px-4 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-all active:scale-95 cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          <span>Tambah Menu Baru</span>
        </button>
      </div>

      {/* Feedback Toast Notification */}
      {feedbackMessage && (
        <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887] text-[#2C1D11] text-xs flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2 font-medium">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#8B5E34] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-[#6B4F35] hover:text-[#2C1D11] text-xs cursor-pointer ml-3 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          className="p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 shadow-md interactive-card animate-card-swipe"
          style={{ "--stagger-index": 1 }}
        >
          <span className="text-[11px] text-[#6B4F35] font-semibold uppercase tracking-wider block">
            Semua Menu
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums text-[#2C1D11] mt-1 block">
            {summary.total}
          </span>
        </div>

        <div
          className="p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 shadow-md interactive-card animate-card-swipe"
          style={{ "--stagger-index": 2 }}
        >
          <span className="text-[11px] text-[#6B4F35] font-semibold uppercase tracking-wider block">
            Menu Aktif (POS)
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums text-[#8B5E34] mt-1 block">
            {summary.active}
          </span>
        </div>

        <div
          className="p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 shadow-md interactive-card animate-card-swipe"
          style={{ "--stagger-index": 3 }}
        >
          <span className="text-[11px] text-[#9A7D60] font-semibold uppercase tracking-wider block">
            Menu Nonaktif
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums text-[#9A7D60] mt-1 block">
            {summary.inactive}
          </span>
        </div>

        <div
          className="p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 shadow-md interactive-card animate-card-swipe"
          style={{ "--stagger-index": 4 }}
        >
          <span className="text-[11px] text-rose-600 font-semibold uppercase tracking-wider block">
            Stok Habis (0)
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums text-rose-600 mt-1 block">
            {summary.outOfStock}
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="rounded-2xl p-4 border border-[#DEB887]/50 bg-white/85 backdrop-blur-md shadow-md space-y-3 animate-card-swipe"
        style={{ "--stagger-index": 5 }}
      >
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:flex-1">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#9A7D60] absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu berdasarkan nama atau deskripsi..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] placeholder-[#9A7D60] focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 text-xs transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9A7D60] hover:text-[#2C1D11] text-xs cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Filter Status Aktif */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0 overflow-x-auto text-xs">
            {[
              { id: "all", label: "Semua Status" },
              { id: "active", label: "Aktif" },
              { id: "inactive", label: "Nonaktif" },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`py-1.5 px-3 rounded-xl font-medium transition-colors cursor-pointer text-xs whitespace-nowrap ${
                  statusFilter === st.id
                    ? "bg-[#8B5E34] text-white font-bold shadow-xs"
                    : "text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Filter Stok */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0 overflow-x-auto text-xs">
            {[
              { id: "all", label: "Semua Stok" },
              { id: "in_stock", label: "Tersedia" },
              { id: "out_of_stock", label: "Habis" },
            ].map((stk) => (
              <button
                key={stk.id}
                type="button"
                onClick={() => setStockFilter(stk.id)}
                className={`py-1.5 px-3 rounded-xl font-medium transition-colors cursor-pointer text-xs whitespace-nowrap ${
                  stockFilter === stk.id
                    ? "bg-[#8B5E34] text-white font-bold shadow-xs"
                    : "text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20"
                }`}
              >
                {stk.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Kategori Menu */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[#DEB887]/30 text-xs pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === "all"
                ? "bg-[#8B5E34] text-white font-bold shadow-xs"
                : "text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20"
            }`}
          >
            Semua Kategori
          </button>
          {POS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat.id
                  ? "bg-[#8B5E34] text-white font-bold shadow-xs"
                  : "text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Daftar Menu */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[#6B4F35] px-1 font-medium">
          <span>Menampilkan {filteredMenus.length} dari {menus.length} menu</span>
        </div>

        {filteredMenus.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#6B4F35] rounded-2xl border border-dashed border-[#DEB887]/50 bg-white/60 backdrop-blur-sm">
            <p className="font-bold text-sm text-[#2C1D11] mb-1">Menu Tidak Ditemukan</p>
            <p>Tidak ada hidangan yang cocok dengan kriteria pencarian atau filter yang dipilih.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMenus.map((menu, index) => {
              const activeVariants = (menu.menu_variants || []).filter((v) => v.is_active);
              const totalVariants = (menu.menu_variants || []).length;
              const isOutOfStock = Number(menu.stock) <= 0;
              const categoryId = getMenuCategory(menu);
              const categoryDef = POS_CATEGORIES.find((c) => c.id === categoryId);

              const imageUrl = menu.image_path
                ? menu.image_path.startsWith("http")
                  ? menu.image_path
                  : `${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "")}/storage/v1/object/public/menu-images/${menu.image_path}`
                : null;

              return (
                <div
                  key={menu.id}
                  data-testid="menu-card"
                  style={{ "--stagger-index": Math.min(index + 6, 12) }}
                  className={`group rounded-2xl p-4.5 border transition-all flex flex-col justify-between relative shadow-md interactive-card animate-card-swipe ${
                    menu.is_active
                      ? "bg-white/85 backdrop-blur-md border-[#DEB887]/50 hover:border-[#DEB887] hover:shadow-xl"
                      : "border-[#DEB887]/30 bg-[#FAF6F0]/60 backdrop-blur-md opacity-75"
                  }`}
                >
                  <div>
                    {/* Header: Gambar / Icon + Badges */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {imageUrl ? (
                          <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#DEB887]/40 shrink-0 bg-[#FAF6F0]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={imageUrl} alt={menu.name} loading="lazy" decoding="async" className="w-full h-full object-cover menu-img-zoom" />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center text-[#8B5E34] shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                          </div>
                        )}

                        <div className="min-w-0">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#DEB887]/30 text-[#3B2616] border border-[#DEB887]/60 inline-block mb-1">
                            {categoryDef?.name || "Menu"}
                          </span>
                          <h3 className="text-sm font-bold text-[#2C1D11] tracking-tight truncate" title={menu.name}>
                            {menu.name}
                          </h3>
                        </div>
                      </div>

                      {/* Status Active/Inactive Badge */}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border shrink-0 ${
                          menu.is_active
                            ? "bg-[#DEB887]/25 text-[#3B2616] border-[#DEB887]"
                            : "bg-[#FAF6F0] text-[#9A7D60] border-[#DEB887]/30"
                        }`}
                      >
                        {menu.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>

                    {/* Deskripsi */}
                    {menu.description && (
                      <p className="text-xs text-[#6B4F35] line-clamp-2 mb-3 leading-relaxed">
                        {menu.description}
                      </p>
                    )}

                    {/* Harga Dasar & Rincian Stok */}
                    <div className="p-3 rounded-xl bg-[#FAF6F0] backdrop-blur-sm border border-[#DEB887]/40 space-y-2 mb-3 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] text-[#6B4F35] font-medium">Harga Dasar:</span>
                        <span className="font-bold text-[#8B5E34] font-mono text-sm">
                          {formatRupiah(menu.price)}
                        </span>
                      </div>

                      {/* Kontrol Stok Cepat */}
                      <div className="flex justify-between items-center pt-2 border-t border-[#DEB887]/30">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-[#6B4F35] font-medium">Stok:</span>
                          <span
                            className={`px-2 py-0.5 rounded-md font-mono font-bold text-[10px] ${
                              isOutOfStock
                                ? "bg-rose-100 text-rose-800 border border-rose-300"
                                : "bg-[#DEB887]/25 text-[#3B2616] border border-[#DEB887]"
                            }`}
                          >
                            {menu.stock} porsi
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickStock(menu, -1)}
                            disabled={isUpdatingStockId === menu.id || isOutOfStock}
                            title="Kurang 1 stok"
                            className="w-6 h-6 rounded-lg bg-white hover:bg-[#DEB887]/20 text-[#3B2616] border border-[#DEB887]/50 flex items-center justify-center font-bold text-xs disabled:opacity-40 cursor-pointer shadow-2xs transition-colors"
                          >
                            -
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStock(menu, 1)}
                            disabled={isUpdatingStockId === menu.id}
                            title="Tambah 1 stok"
                            className="w-6 h-6 rounded-lg bg-[#8B5E34] hover:bg-[#6F4824] text-white flex items-center justify-center font-bold text-xs disabled:opacity-40 cursor-pointer shadow-2xs transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Info Varian */}
                    <div className="flex items-center justify-between text-xs px-1 mb-3">
                      <span className="text-[#6B4F35]">
                        Varian:{" "}
                        <span className="font-bold font-mono text-[#2C1D11]">
                          {totalVariants > 0 ? `${activeVariants.length} aktif / ${totalVariants} total` : "Tidak ada"}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleManageVariants(menu)}
                        className="text-[#8B5E34] hover:text-[#6F4824] font-semibold underline cursor-pointer text-xs"
                      >
                        Kelola Varian →
                      </button>
                    </div>
                  </div>

                  {/* Card Actions Footer */}
                  <div className="pt-3 border-t border-[#DEB887]/30 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleMenuStatus(menu)}
                      className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        menu.is_active
                          ? "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200"
                          : "bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F]"
                      }`}
                    >
                      {menu.is_active ? "Nonaktifkan" : "Aktifkan"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditMenu(menu)}
                        aria-label={`Edit menu ${menu.name}`}
                        className="py-1.5 px-3 rounded-xl bg-white hover:bg-[#DEB887]/20 text-[#4A321F] font-semibold text-xs border border-[#DEB887] transition-colors cursor-pointer shadow-2xs"
                      >
                        Edit Menu
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Form Tambah / Ubah Menu */}
      <MenuFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        menu={activeFormMenu}
        onSaved={handleMenuSaved}
      />

      {/* Modal Kelola Varian Menu */}
      <VariantManagerModal
        isOpen={isVariantOpen}
        onClose={() => setIsVariantOpen(false)}
        menu={activeVariantMenu}
        onVariantsUpdated={handleVariantsUpdated}
      />

      {/* Modal Konfirmasi Nonaktifkan Menu */}
      <Modal
        isOpen={Boolean(confirmDeactivateMenu)}
        onClose={() => !isTogglingStatus && setConfirmDeactivateMenu(null)}
        ariaLabelledBy="deactivate-menu-title"
        ariaDescribedBy="deactivate-menu-desc"
      >
        <div className="glass-modal w-full max-w-md rounded-2xl p-6 bg-white/95 border border-[#DEB887] shadow-2xl text-[#2C1D11] animate-modal-card">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h3 id="deactivate-menu-title" className="text-base font-extrabold text-[#2C1D11]">
                Nonaktifkan Menu?
              </h3>
              <p id="deactivate-menu-desc" className="text-xs text-[#6B4F35] mt-1.5 leading-relaxed">
                Anda akan menonaktifkan{" "}
                <strong className="text-[#2C1D11] font-bold">
                  &ldquo;{confirmDeactivateMenu?.name}&rdquo;
                </strong>
                . Menu tidak akan tampil di Halaman POS kasir, namun riwayat transaksi lama tetap aman.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={isTogglingStatus}
              onClick={() => setConfirmDeactivateMenu(null)}
              className="px-4 py-2 rounded-xl bg-white hover:bg-[#FAF6F0] border border-[#DEB887] text-[#4A321F] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isTogglingStatus}
              onClick={() => confirmDeactivateMenu && executeToggleMenuStatus(confirmDeactivateMenu)}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              {isTogglingStatus ? (
                <>
                  <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Ya, Nonaktifkan</span>
              )}
            </button>
          </div>
        </div>
      </Modal>

      <StatusFeedbackModal
        isOpen={Boolean(statusModal)}
        type={statusModal?.type || "success"}
        title={statusModal?.title}
        description={statusModal?.description}
        meta={statusModal?.meta}
        autoCloseMs={1400}
        actionLabel="Selesai"
        onClose={() => setStatusModal(null)}
      />
    </div>
  );
}
