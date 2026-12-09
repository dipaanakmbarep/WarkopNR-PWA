"use client";

/**
 * File ini dibuat untuk: Mengorkestrasi seluruh state terminal kasir POS (katalog menu realtime, keranjang, checkout, cetak struk, dan sinkronisasi antrean).
 * Hubungan modul: Dirender oleh src/app/(authenticated)/pos/page.js; menghubungkan MenuSearch, MenuCatalog, CartPanel, CartMobileDrawer, VariantModal, CheckoutModal, ReceiptModal, dan SyncQueueModal.
 */

import { useState, useMemo, useEffect, useCallback } from "react";
import MenuSearch from "./menu-search";
import MenuCatalog from "./menu-catalog";
import CartPanel from "./cart-panel";
import CartMobileDrawer from "./cart-mobile-drawer";
import CheckoutModal from "./checkout-modal";
import ReceiptModal from "./receipt-modal";
import SyncQueueModal from "./sync-queue-modal";
import VariantModal from "./variant-modal";
import { getMenuCategory } from "@/lib/constants/categories";
import { useNetworkSync } from "@/hooks/use-network-sync";
import { cacheMenus, getCachedMenus } from "@/lib/offline/db";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast";
import { ENABLE_OFFLINE_SYNC } from "@/lib/config/features";

/**
 * Komponen tata letak utama POS dua kolom (Katalog Kiri 65%, Keranjang Kanan 35%) dengan dukungan Supabase Realtime stok.
 * @param {{ initialMenus: Array<object>, user: object, profile: object }} props Daftar menu awal dan identitas kasir aktif.
 * @returns {JSX.Element} Antarmuka lengkap kasir POS.
 */
export default function POSLayout({ initialMenus, user, profile }) {
  const [menus, setMenus] = useState(initialMenus || []);
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [stockFilter, setStockFilter] = useState("all"); // 'all' | 'in_stock' | 'out_of_stock'
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [activeVariantMenu, setActiveVariantMenu] = useState(null);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [checkoutSession, setCheckoutSession] = useState(null);
  const [completedTransaction, setCompletedTransaction] = useState(null);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const { showToast } = useToast();

  const {
    isOnline,
    isNetworkConnected,
    isCloudReachable,
    isSyncing,
    queueSummary,
    refreshSummary,
    triggerSync,
  } = useNetworkSync(user?.id);

  // Simpan / update cache menu di IndexedDB saat ada data menu awal dari server (jika ENABLE_OFFLINE_SYNC aktif)
  useEffect(() => {
    let isMounted = true;
    if (!ENABLE_OFFLINE_SYNC) return;

    if (initialMenus && initialMenus.length > 0) {
      cacheMenus(initialMenus);
    } else if (typeof window !== "undefined" && window.indexedDB) {
      // Jika offline dan server tidak memberikan menu, muat dari cache lokal
      getCachedMenus().then((cached) => {
        if (isMounted && cached && cached.length > 0) {
          setMenus(cached);
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [initialMenus]);

  // Fungsi sinkronisasi katalog menu riil dari Supabase server beserta varian aktif
  const refreshMenusFromServer = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.onLine) return;
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("menus")
        .select("id, name, category, description, price, stock, image_path, is_active, menu_variants(id, name, price, is_active)")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        const sanitized = data.map((m) => ({
          ...m,
          menu_variants: Array.isArray(m.menu_variants)
            ? m.menu_variants.filter((v) => v.is_active).sort((a, b) => a.price - b.price)
            : [],
        }));
        setMenus(sanitized);
        if (ENABLE_OFFLINE_SYNC) {
          await cacheMenus(sanitized);
        }
      }
    } catch {
      // Pertahankan state lokal jika network error
    }
  }, []);

  // Sinkronisasi realtime stok antarperangkat (Supabase Realtime + Polling fallback saat online)
  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();

    // 1. Supabase Realtime Channel: Mendengarkan mutasi langsung tabel menus
    const channel = supabase
      .channel("pos-realtime-menus")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "menus" },
        (payload) => {
          if (!isMounted) return;
          const { eventType, new: newRow, old: oldRow } = payload;
          if (eventType === "UPDATE" && newRow) {
            setMenus((prev) => {
              const updated = prev.map((m) => (m.id === newRow.id ? { ...m, ...newRow } : m));
              if (ENABLE_OFFLINE_SYNC) cacheMenus(updated).catch(() => {});
              return updated;
            });
          } else if (eventType === "INSERT" && newRow?.is_active) {
            setMenus((prev) => {
              const exists = prev.some((m) => m.id === newRow.id);
              const updated = exists ? prev.map((m) => (m.id === newRow.id ? newRow : m)) : [...prev, newRow];
              if (ENABLE_OFFLINE_SYNC) cacheMenus(updated).catch(() => {});
              return updated;
            });
          } else if (eventType === "DELETE" && oldRow?.id) {
            setMenus((prev) => {
              const updated = prev.filter((m) => m.id !== oldRow.id);
              if (ENABLE_OFFLINE_SYNC) cacheMenus(updated).catch(() => {});
              return updated;
            });
          }
        }
      )
      .subscribe();

    // 2. Sinkronkan saat window tab kasir kembali aktif
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && typeof navigator !== "undefined" && navigator.onLine) {
        refreshMenusFromServer();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // 3. Heartbeat berkala (15 detik hanya saat tab aktif & online) sebagai fallback selain Supabase Realtime
    const intervalId = setInterval(() => {
      if (
        isMounted &&
        typeof document !== "undefined" &&
        document.visibilityState === "visible" &&
        typeof navigator !== "undefined" &&
        navigator.onLine
      ) {
        refreshMenusFromServer();
      }
    }, 15000);

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, [refreshMenusFromServer]);

  // Keranjang efektif yang diselaraskan dengan batas ketersediaan stok menu terkini (derived state)
  const effectiveCart = useMemo(() => {
    if (cart.length === 0) return cart;

    // Peta O(1) lookup menu berdasarkan ID serta sisa stok per menu id
    const menuById = new Map();
    const stockRemaining = {};
    for (const m of menus) {
      menuById.set(m.id, m);
      stockRemaining[m.id] = m.stock;
    }

    const result = [];
    for (const item of cart) {
      const latestMenu = menuById.get(item.menu.id);
      if (!latestMenu || latestMenu.stock <= 0) continue;

      const available = stockRemaining[item.menu.id] ?? 0;
      if (available <= 0) continue;

      const clampedQty = Math.min(item.quantity, available);
      stockRemaining[item.menu.id] = available - clampedQty;

      // Sinkronkan varian terkini jika ada
      let latestVariant = item.variant;
      if (item.variant && latestMenu.menu_variants) {
        latestVariant =
          latestMenu.menu_variants.find((v) => v.id === item.variant.id) || item.variant;
      }

      const unitPrice = latestVariant ? Number(latestVariant.price) : Number(latestMenu.price);

      result.push({
        ...item,
        menu: latestMenu,
        variant: latestVariant,
        unitPrice,
        quantity: clampedQty,
      });
    }
    return result;
  }, [cart, menus]);

  // Map untuk lookup total kuantitas per menu id di keranjang (lintas varian dan catatan)
  const cartMap = useMemo(() => {
    const map = {};
    for (const item of effectiveCart) {
      map[item.menu.id] = (map[item.menu.id] || 0) + item.quantity;
    }
    return map;
  }, [effectiveCart]);

  // Hitung total item & total nominal
  const { totalItems, totalAmount } = useMemo(() => {
    let items = 0;
    let amount = 0;
    for (const item of effectiveCart) {
      items += item.quantity;
      amount += Number(item.unitPrice) * item.quantity;
    }
    return { totalItems: items, totalAmount: amount };
  }, [effectiveCart]);

  // Filter menu berdasarkan kategori, query pencarian, dan ketersediaan stok
  const filteredMenus = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return menus.filter((menu) => {
      // 1. Filter kategori
      if (categoryFilter !== "all") {
        const cat = getMenuCategory(menu);
        if (cat !== categoryFilter) return false;
      }

      // 2. Filter ketersediaan stok
      if (stockFilter === "in_stock" && menu.stock <= 0) return false;
      if (stockFilter === "out_of_stock" && menu.stock > 0) return false;

      // 3. Filter pencarian teks nama dan deskripsi
      if (!normalizedQuery) return true;
      const matchName = menu.name.toLowerCase().includes(normalizedQuery);
      const matchDesc = menu.description ? menu.description.toLowerCase().includes(normalizedQuery) : false;
      return matchName || matchDesc;
    });
  }, [menus, categoryFilter, stockFilter, searchQuery]);

  // Handler: Tambah menu ke keranjang dengan varian dan catatan opsional
  const handleAddToCartWithVariant = useCallback(({ menu, variant = null, quantity = 1, notes = "" }) => {
    if (!menu || menu.stock <= 0) return;

    setCart((prev) => {
      const currentTotalMenuQty = prev
        .filter((item) => item.menu.id === menu.id)
        .reduce((sum, item) => sum + item.quantity, 0);

      const availableStock = menu.stock - currentTotalMenuQty;
      if (availableStock <= 0) return prev;

      const qtyToAdd = Math.min(quantity, availableStock);
      if (qtyToAdd <= 0) return prev;

      const cleanNotes = (notes || "").trim().slice(0, 150);
      const cartItemId = `${menu.id}_${variant?.id || "base"}_${encodeURIComponent(cleanNotes)}`;
      const unitPrice = variant ? Number(variant.price) : Number(menu.price);

      const existingIndex = prev.findIndex((item) => item.cartItemId === cartItemId);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + qtyToAdd,
        };
        return updated;
      }

      return [
        ...prev,
        {
          cartItemId,
          menu,
          variant: variant || null,
          unitPrice,
          quantity: qtyToAdd,
          notes: cleanNotes,
        },
      ];
    });

    const variantLabel = variant?.name ? ` (${variant.name})` : "";
    setCartPulseKey((k) => k + 1);
    showToast(`${menu.name}${variantLabel} ditambahkan ke keranjang`, "success", 2200);
  }, [showToast]);

  // Handler: Pilih menu dari katalog (membuka modal jika ada varian, atau langsung tambah jika single-price)
  const handleSelectMenu = useCallback((menu) => {
    const activeVariants = (menu.menu_variants || []).filter((v) => v.is_active);
    if (activeVariants.length > 0) {
      setActiveVariantMenu(menu);
    } else {
      handleAddToCartWithVariant({
        menu,
        variant: null,
        quantity: 1,
        notes: "",
      });
    }
  }, [handleAddToCartWithVariant]);

  // Handler: Update kuantitas (+1 atau -1) berdasarkan cartItemId
  const handleUpdateQuantity = useCallback((cartItemId, delta) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.cartItemId === cartItemId);
      if (existingIndex === -1) return prev;

      const item = prev[existingIndex];
      const newQty = item.quantity + delta;

      // Jika kuantitas turun ke <= 0, hapus dari keranjang
      if (newQty <= 0) {
        return prev.filter((i) => i.cartItemId !== cartItemId);
      }

      // Pastikan total kuantitas menu ini tidak melampaui stok menu
      const otherItemsMenuQty = prev
        .filter((i) => i.menu.id === item.menu.id && i.cartItemId !== cartItemId)
        .reduce((sum, i) => sum + i.quantity, 0);

      if (otherItemsMenuQty + newQty > item.menu.stock) {
        return prev;
      }

      const updated = [...prev];
      updated[existingIndex] = {
        ...item,
        quantity: newQty,
      };
      return updated;
    });
  }, []);

  // Handler: Update catatan item keranjang
  const handleUpdateNotes = useCallback((cartItemId, newNotes) => {
    const cleanNotes = (newNotes || "").slice(0, 150);
    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.cartItemId === cartItemId);
      if (existingIndex === -1) return prev;

      const item = prev[existingIndex];
      const newCartItemId = `${item.menu.id}_${item.variant?.id || "base"}_${encodeURIComponent(cleanNotes)}`;

      // Jika catatan baru membuat cartItemId sama dengan item lain, gabungkan kuantitasnya
      const duplicateIndex = prev.findIndex((i) => i.cartItemId === newCartItemId);
      if (duplicateIndex > -1 && duplicateIndex !== existingIndex) {
        const updated = prev.filter((_, idx) => idx !== existingIndex);
        const targetIndex = duplicateIndex > existingIndex ? duplicateIndex - 1 : duplicateIndex;
        updated[targetIndex] = {
          ...updated[targetIndex],
          quantity: updated[targetIndex].quantity + item.quantity,
        };
        return updated;
      }

      const updated = [...prev];
      updated[existingIndex] = {
        ...item,
        cartItemId: newCartItemId,
        notes: cleanNotes,
      };
      return updated;
    });
  }, []);

  // Handler: Hapus item dari keranjang
  const handleRemove = useCallback((cartItemId) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  // Handler: Kosongkan seluruh keranjang
  const handleClearCart = useCallback(() => {
    // Jika ada transaksi in_doubt yang tertahan, keranjang tidak boleh dikosongkan sembarangan
    if (checkoutSession && (checkoutSession.status === "in_doubt" || checkoutSession.status === "submitting")) {
      return;
    }
    setCart([]);
    setCheckoutSession(null);
  }, [checkoutSession]);

  // Handler: Lanjut ke Pembayaran (buka modal checkout & kelola session lifecycle)
  const handleProceedToCheckout = useCallback(() => {
    if (effectiveCart.length === 0) return;
    setIsMobileCartOpen(false);

    setCheckoutSession((prev) => {
      // Jika sudah ada session yang sedang in_doubt (menunggu retry) atau submitting, pertahankan penuh!
      if (prev && (prev.status === "in_doubt" || prev.status === "submitting")) {
        return prev;
      }

      // Jika belum ada sesi atau sesi sebelumnya gagal definitif / idle, buat sesi checkout baru
      const timestamp = Date.now().toString().slice(-6);
      const rand = Math.random().toString(36).substring(2, 6).toUpperCase();

      return {
        transactionId: crypto.randomUUID(),
        transactionCode: `TRX-${timestamp}-${rand}`,
        transactionTime: new Date().toISOString(),
        status: "idle", // 'idle' | 'submitting' | 'in_doubt' | 'failed'
        errorMessage: null,
        paymentMethod: prev?.paymentMethod || "tunai",
        cashReceived: totalAmount,
        qrisImagePath: null,
        snapshotItems: effectiveCart.map((item) => ({
          menu_id: item.menu.id,
          menu_name_snapshot: item.menu.name,
          variant_id: item.variant?.id || null,
          variant_name_snapshot: item.variant?.name || null,
          quantity: item.quantity,
          unit_price: Number(item.unitPrice),
          notes: item.notes || null,
        })),
        totalAmount,
      };
    });

    setIsCheckoutOpen(true);
  }, [effectiveCart, totalAmount]);

  // Handler: Update field checkout session dari CheckoutModal
  const handleUpdateCheckoutSession = useCallback((updater) => {
    setCheckoutSession((prev) => {
      if (!prev) return prev;
      const updates = typeof updater === "function" ? updater(prev) : updater;
      return { ...prev, ...updates };
    });
  }, []);

  // Handler: Batalkan / Reset Sesi Checkout
  const handleResetCheckoutSession = useCallback(() => {
    setCheckoutSession(null);
    setIsCheckoutOpen(false);
  }, []);

  // Handler: Checkout Sukses
  const handleCheckoutSuccess = useCallback((receiptData) => {
    // 1. Kurangi stok lokal seketika (zero latency) pada perangkat yang bertransaksi
    if (receiptData?.items && Array.isArray(receiptData.items)) {
      setMenus((prevMenus) => {
        const updated = prevMenus.map((menu) => {
          const purchased = receiptData.items.filter((i) => i.menu_id === menu.id);
          if (purchased.length > 0) {
            const deductQty = purchased.reduce((sum, p) => sum + (parseInt(p.quantity, 10) || 0), 0);
            return {
              ...menu,
              stock: Math.max(0, menu.stock - deductQty),
            };
          }
          return menu;
        });
        // Perbarui cache IndexedDB lokal jika ENABLE_OFFLINE_SYNC aktif
        if (ENABLE_OFFLINE_SYNC) {
          cacheMenus(updated).catch(() => {});
        }
        return updated;
      });
    }

    // 2. Kosongkan keranjang hanya setelah transaksi berhasil
    setCart([]);
    // 3. Akhiri checkout session secara definitif agar transaksi berikutnya mendapatkan UUID & Code baru
    setCheckoutSession(null);
    // 4. Tutup modal checkout
    setIsCheckoutOpen(false);
    // 5. Perbarui data ringkasan antrean
    refreshSummary();
    // 6. Tampilkan modal struk
    setCompletedTransaction(receiptData);

    // 7. Jika online, sinkronkan data master dari server secara autoritatif
    if (typeof navigator !== "undefined" && navigator.onLine) {
      refreshMenusFromServer();
    }
  }, [refreshMenusFromServer, refreshSummary]);

  // Handler: Transaksi Baru dari Struk
  const handleNewTransaction = useCallback(() => {
    setCompletedTransaction(null);
    setCheckoutSession(null);
  }, []);

  return (
    <div className="relative text-[#2C1D11]">
      {/* Network & Offline Synchronization Bar (Hidden by default via ENABLE_OFFLINE_SYNC) */}
      {ENABLE_OFFLINE_SYNC && (
        <div className="mb-5 p-3 sm:p-4 rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 flex flex-wrap items-center justify-between gap-3 shadow-md">
          {/* Status Koneksi */}
          <div className="flex items-center gap-2.5">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                isOnline
                  ? "bg-[#DEB887]/25 border-[#DEB887] text-[#3B2616]"
                  : isNetworkConnected && !isCloudReachable
                  ? "bg-amber-100 border-amber-300 text-amber-900"
                  : "bg-rose-100 border-rose-300 text-rose-800"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isOnline
                    ? "bg-[#8B5E34] animate-pulse"
                    : isNetworkConnected && !isCloudReachable
                    ? "bg-amber-500 animate-pulse"
                    : "bg-rose-600"
                }`}
              />
              <span>
                {isOnline
                  ? "Online (Cloud Supabase)"
                  : isNetworkConnected && !isCloudReachable
                  ? "Wi-Fi Terhubung (Cloud Belum Terjangkau)"
                  : "Mode Offline (Penyimpanan Lokal)"}
              </span>
            </div>

            {/* Badge Pending Antrean */}
            {queueSummary.pending > 0 && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-xs font-mono">
                <span className="font-bold">{queueSummary.pending}</span> pending
              </div>
            )}

            {/* Badge Konflik */}
            {queueSummary.conflict > 0 && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-mono">
                <span className="font-bold">{queueSummary.conflict}</span> konflik
              </div>
            )}
          </div>

          {/* Tombol Antrean & Sinkronisasi */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSyncModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#DEB887]/20 text-[#4A321F] text-xs font-semibold border border-[#DEB887] hover:border-[#8B5E34] flex items-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`w-3.5 h-3.5 text-[#8B5E34] ${isSyncing ? "animate-spin" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>
                {isSyncing ? "Menyinkronkan..." : `Antrean Sync (${queueSummary.pending})`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 2-Column Responsive Layout: Desktop Split 65:35 */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Column (65%): Search, Filter, and Menu Catalog */}
        <div className="w-full lg:w-[65%] min-w-0">
          <MenuSearch
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            stockFilter={stockFilter}
            onFilterChange={setStockFilter}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            totalMenusCount={menus.length}
            filteredCount={filteredMenus.length}
          />

          {menus.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#6B4F35] rounded-2xl border border-dashed border-[#DEB887]/50 bg-[#FAF6F0]">
              <p className="font-bold text-sm text-[#2C1D11] mb-1">
                {ENABLE_OFFLINE_SYNC ? "Katalog Menu Belum Tersedia Offline" : "Katalog Menu Belum Tersedia"}
              </p>
              <p className="text-[#6B4F35] max-w-md mx-auto">
                {ENABLE_OFFLINE_SYNC
                  ? "Perangkat belum memiliki cache katalog menu. Harap sambungkan perangkat ke internet setidaknya sekali untuk mengunduh daftar menu awal."
                  : "Belum ada menu aktif yang ditemukan atau koneksi ke database sedang terputus."}
              </p>
            </div>
          ) : (
            <MenuCatalog
              menus={filteredMenus}
              cartMap={cartMap}
              onAddToCart={handleSelectMenu}
            />
          )}
        </div>

        {/* Right Column (35%): Desktop Cart Panel (Sticky) */}
        <aside
          className="hidden lg:block lg:w-[35%] shrink-0 sticky top-20 h-[calc(100vh-6.5rem)] rounded-2xl bg-white/85 backdrop-blur-md border border-[#DEB887]/50 overflow-hidden shadow-md animate-cart-enter"
          aria-label="Panel Keranjang Pesanan Desktop"
        >
          <CartPanel
            cart={effectiveCart}
            totalItems={totalItems}
            totalAmount={totalAmount}
            cartPulseKey={cartPulseKey}
            onUpdateQuantity={handleUpdateQuantity}
            onUpdateNotes={handleUpdateNotes}
            onRemove={handleRemove}
            onClearCart={handleClearCart}
            onProceedToCheckout={handleProceedToCheckout}
          />
        </aside>
      </div>

      {/* Mobile Cart Floating Trigger & Modal Drawer */}
      <CartMobileDrawer
        isOpen={isMobileCartOpen}
        onOpen={() => setIsMobileCartOpen(true)}
        onClose={() => setIsMobileCartOpen(false)}
        cart={effectiveCart}
        totalItems={totalItems}
        totalAmount={totalAmount}
        cartPulseKey={cartPulseKey}
        onUpdateQuantity={handleUpdateQuantity}
        onUpdateNotes={handleUpdateNotes}
        onRemove={handleRemove}
        onClearCart={handleClearCart}
        onProceedToCheckout={handleProceedToCheckout}
      />

      {/* Modal Pilih Varian Menu */}
      <VariantModal
        isOpen={Boolean(activeVariantMenu)}
        onClose={() => setActiveVariantMenu(null)}
        menu={activeVariantMenu}
        onAddToCart={handleAddToCartWithVariant}
        cartQuantity={activeVariantMenu ? (cartMap[activeVariantMenu.id] || 0) : 0}
      />

      {/* Modal Checkout & Pembayaran (Tunai / QRIS) */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        session={checkoutSession}
        onUpdateSession={handleUpdateCheckoutSession}
        onResetSession={handleResetCheckoutSession}
        cart={effectiveCart}
        totalAmount={totalAmount}
        userId={user?.id}
        cashierName={profile?.display_name || user?.email}
        isOnline={isOnline}
        onCheckoutSuccess={handleCheckoutSuccess}
      />

      {/* Modal Struk Digital & Cetak Thermal */}
      <ReceiptModal
        transaction={completedTransaction}
        cashierName={profile?.display_name || user?.email}
        onNewTransaction={handleNewTransaction}
      />

      {/* Modal Antrean & Sinkronisasi (Hidden by default via ENABLE_OFFLINE_SYNC) */}
      {ENABLE_OFFLINE_SYNC && (
        <SyncQueueModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          isOnline={isOnline}
          isNetworkConnected={isNetworkConnected}
          isCloudReachable={isCloudReachable}
          isSyncing={isSyncing}
          queueSummary={queueSummary}
          onTriggerSync={triggerSync}
          currentUserId={user?.id}
        />
      )}
    </div>
  );
}
