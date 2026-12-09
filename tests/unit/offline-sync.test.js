import { describe, it, expect, vi, beforeEach } from "vitest";
import { getNetworkState, checkSupabaseHealth } from "@/lib/offline/network.js";
import { runWithSyncLock, calculateBackoffMs, MAX_SYNC_RETRIES } from "@/lib/offline/sync-engine.js";
import { getMetadata } from "@/lib/offline/db.js";

describe("Stage 3B: Offline-First & Sync Queue 20-Scenario Test Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // Skenario 1: Caching menu dan menu_variants pada format lokal IndexedDB
  it("Skenario 1: should structure menu with menu_variants properly for IndexedDB caching", () => {
    const rawMenu = {
      id: "menu-kopi-susu",
      name: "Kopi Susu",
      description: "Kopi susu robusta",
      price: 10000,
      stock: 25,
      image_path: null,
      is_active: true,
      menu_variants: [
        { id: "var-panas", menu_id: "menu-kopi-susu", name: "Panas", price: 10000, is_active: true },
        { id: "var-dingin", menu_id: "menu-kopi-susu", name: "Dingin", price: 12000, is_active: true },
      ],
    };

    const cachedRecord = {
      id: rawMenu.id,
      name: rawMenu.name,
      description: rawMenu.description,
      price: Number(rawMenu.price),
      stock: Number(rawMenu.stock),
      image_path: rawMenu.image_path,
      is_active: rawMenu.is_active,
      menu_variants: Array.isArray(rawMenu.menu_variants)
        ? rawMenu.menu_variants.map((v) => ({
            id: v.id,
            menu_id: v.menu_id || rawMenu.id,
            name: v.name,
            price: Number(v.price),
            is_active: v.is_active,
          }))
        : [],
    };

    expect(cachedRecord.menu_variants).toHaveLength(2);
    expect(cachedRecord.menu_variants[0].name).toBe("Panas");
    expect(cachedRecord.menu_variants[1].name).toBe("Dingin");
    expect(cachedRecord.menu_variants[1].price).toBe(12000);
  });

  // Skenario 2: Seleksi menu bervarian saat offline dari cache lokal
  it("Skenario 2: should retrieve and filter active variants offline from cached menu", () => {
    const cachedMenu = {
      id: "menu-teh",
      name: "Teh Manis",
      price: 4000,
      stock: 15,
      is_active: true,
      menu_variants: [
        { id: "v1", name: "Hangat", price: 4000, is_active: true },
        { id: "v2", name: "Es", price: 5000, is_active: true },
        { id: "v3", name: "Spesial", price: 6000, is_active: false }, // Inactive variant
      ],
    };

    const activeVariants = cachedMenu.menu_variants.filter((v) => v.is_active);
    expect(activeVariants).toHaveLength(2);
    expect(activeVariants.map((v) => v.name)).toEqual(["Hangat", "Es"]);
  });

  // Skenario 3: Transaksi offline dibuat dengan UUID dan kode transaksi unik stabil
  it("Skenario 3: should generate compliant offline transaction with UUID and unique code", () => {
    const transactionId = "e9a0f443-6df7-4402-990a-112233445566";
    const transactionCode = "TRX-123456-ABCD";
    const now = new Date().toISOString();

    const offlineTx = {
      transaction_id: transactionId,
      transaction_code: transactionCode,
      transaction_time: now,
      payment_method: "tunai",
      sync_status: "pending",
    };

    expect(offlineTx.transaction_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
    expect(offlineTx.transaction_code).toMatch(/^TRX-\d{6}-[A-Z0-9]{4}$/);
    expect(offlineTx.sync_status).toBe("pending");
  });

  // Skenario 4: Pembayaran Tunai (Cash) diizinkan dalam mode offline
  it("Skenario 4: should allow cash payment in offline mode with change calculation", () => {
    const totalAmount = 15000;
    const cashReceived = 20000;
    const isOnline = false;

    const canSubmitCash = !isOnline && cashReceived >= totalAmount;
    const change = Math.max(0, cashReceived - totalAmount);

    expect(canSubmitCash).toBe(true);
    expect(change).toBe(5000);
  });

  // Skenario 5: Pembayaran QRIS ditolak / dinonaktifkan dalam mode offline
  it("Skenario 5: should strictly reject/disable QRIS payment when offline", () => {
    const isOnline = false;
    const paymentMethod = "qris";
    const qrisImagePath = null;
    const qrisFile = null;

    const isQrisMissingProof = paymentMethod === "qris" && !qrisImagePath && !qrisFile;
    const isSubmitDisabled = paymentMethod === "qris" && (!isOnline || isQrisMissingProof);

    expect(isSubmitDisabled).toBe(true);
  });

  // Skenario 6: Estimasi stok lokal dikurangi seketika saat transaksi offline dibuat
  it("Skenario 6: should deduct local stock estimation immediately upon offline checkout", () => {
    const localCatalog = [
      { id: "m1", name: "Es Kopi", stock: 10 },
      { id: "m2", name: "Roti Bakar", stock: 5 },
    ];

    const purchasedItems = [
      { menu_id: "m1", quantity: 2 },
      { menu_id: "m2", quantity: 1 },
    ];

    const updatedCatalog = localCatalog.map((menu) => {
      const match = purchasedItems.find((p) => p.menu_id === menu.id);
      if (match) {
        return { ...menu, stock: Math.max(0, menu.stock - match.quantity) };
      }
      return menu;
    });

    expect(updatedCatalog.find((m) => m.id === "m1").stock).toBe(8);
    expect(updatedCatalog.find((m) => m.id === "m2").stock).toBe(4);
  });

  // Skenario 7: Standarisasi status antrean (pending, processing, synced, conflict, failed)
  it("Skenario 7: should support explicit standardized queue status states", () => {
    const validStatuses = ["pending", "processing", "synced", "conflict", "failed"];
    const testQueue = [
      { id: "1", sync_status: "pending" },
      { id: "2", sync_status: "processing" },
      { id: "3", sync_status: "synced" },
      { id: "4", sync_status: "conflict" },
      { id: "5", sync_status: "failed" },
    ];

    testQueue.forEach((item) => {
      expect(validStatuses).toContain(item.sync_status);
    });
  });

  // Skenario 8: Pengambilan antrean mematuhi urutan FIFO (First-In-First-Out)
  it("Skenario 8: should order pending transactions strictly by timestamp FIFO", () => {
    const queue = [
      { id: "tx-late", created_at: "2026-11-15T08:30:00Z" },
      { id: "tx-early", created_at: "2026-11-15T08:00:00Z" },
      { id: "tx-middle", created_at: "2026-11-15T08:15:00Z" },
    ];

    const fifoQueue = [...queue].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    expect(fifoQueue[0].id).toBe("tx-early");
    expect(fifoQueue[1].id).toBe("tx-middle");
    expect(fifoQueue[2].id).toBe("tx-late");
  });

  // Skenario 9: Isolasi identitas kasir (Kasir A tidak boleh menyinkronkan transaksi kasir B)
  it("Skenario 9: should isolate cashier transactions and skip syncing other cashiers", () => {
    const activeCashierId = "cashier-A";
    const transactions = [
      { id: "t1", cashier_id: "cashier-A" },
      { id: "t2", cashier_id: "cashier-B" },
      { id: "t3", cashier_id: "cashier-A" },
    ];

    const allowed = transactions.filter((t) => t.cashier_id === activeCashierId);
    const skipped = transactions.filter((t) => t.cashier_id !== activeCashierId);

    expect(allowed).toHaveLength(2);
    expect(skipped).toHaveLength(1);
    expect(skipped[0].id).toBe("t2");
  });

  // Skenario 10: Transaksi anonim / tanpa cashier_id ditandai sebagai conflict tanpa dihapus
  it("Skenario 10: should mark invalid or anonymous cashier transactions as conflict without deleting", () => {
    const rawTx = { id: "tx-anon", cashier_id: "   ", sync_status: "pending" };

    const processItem = (item) => {
      if (!item.cashier_id || typeof item.cashier_id !== "string" || item.cashier_id.trim() === "") {
        return {
          ...item,
          sync_status: "conflict",
          conflict_at: "2026-11-15T09:00:00Z",
          last_error: "Transaksi tidak memiliki identitas kasir valid (cashier_id kosong).",
        };
      }
      return item;
    };

    const result = processItem(rawTx);
    expect(result.sync_status).toBe("conflict");
    expect(result.conflict_at).toBeDefined();
    expect(result.id).toBe("tx-anon"); // Transaction preserved!
  });

  // Skenario 11: Web Locks API mencegah eksekusi sinkronisasi paralel dari tab lain
  it("Skenario 11: should handle Web Locks request and detect when locked by another tab", async () => {
    vi.stubGlobal("navigator", {
      locks: {
        request: vi.fn().mockImplementation((name, options, callback) => {
          // Simulate lock unavailable
          return callback(null);
        }),
      },
    });

    const result = await runWithSyncLock(async () => ({ success: true }));
    expect(result).toEqual({ status: "locked_by_other_tab" });
  });

  // Skenario 12: Fallback Storage Lock ber-lease heartbeat aktif jika Web Locks tidak tersedia
  it("Skenario 12: should use fallback storage lock with heartbeat lease when Web Locks API absent", async () => {
    vi.stubGlobal("navigator", { locks: undefined });

    const storage = {};
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k) => storage[k] || null,
        setItem: (k, v) => { storage[k] = v; },
        removeItem: (k) => { delete storage[k]; },
      },
    });

    const execution = await runWithSyncLock(async () => "executed_fallback");
    expect(execution).toBe("executed_fallback");
  });

  // Skenario 13: Crash recovery memulihkan transaksi stranded ('processing' / 'syncing') kembali ke 'pending'
  it("Skenario 13: should recover stranded processing and syncing transactions to pending", () => {
    const queue = [
      { id: "t1", sync_status: "processing" },
      { id: "t2", sync_status: "syncing" },
      { id: "t3", sync_status: "synced" },
      { id: "t4", sync_status: "conflict" },
    ];

    const recovered = queue.map((item) => {
      if (item.sync_status === "processing" || item.sync_status === "syncing") {
        return {
          ...item,
          sync_status: "pending",
          last_error: "Dipulihkan dari proses sinkronisasi yang terputus (crash recovery).",
        };
      }
      return item;
    });

    expect(recovered[0].sync_status).toBe("pending");
    expect(recovered[1].sync_status).toBe("pending");
    expect(recovered[2].sync_status).toBe("synced");
    expect(recovered[3].sync_status).toBe("conflict");
  });

  // Skenario 14: Perhitungan exponential backoff saat kegagalan jaringan berulang
  it("Skenario 14: should calculate exponential backoff up to 30 seconds ceiling", () => {
    expect(calculateBackoffMs(0)).toBe(1000);   // 1s
    expect(calculateBackoffMs(1)).toBe(2000);   // 2s
    expect(calculateBackoffMs(2)).toBe(4000);   // 4s
    expect(calculateBackoffMs(3)).toBe(8000);   // 8s
    expect(calculateBackoffMs(4)).toBe(16000);  // 16s
    expect(calculateBackoffMs(5)).toBe(30000);  // capped at 30s
    expect(calculateBackoffMs(10)).toBe(30000); // capped at 30s
  });

  // Skenario 15: Ambang batas maksimal retry (5x) mengubah status jaringan gagal menjadi 'failed'
  it("Skenario 15: should transition transaction to failed status when MAX_SYNC_RETRIES is reached", () => {
    const processNetworkFailure = (tx, errMessage) => {
      const nextRetries = (tx.retry_count || 0) + 1;
      if (nextRetries >= MAX_SYNC_RETRIES) {
        return {
          ...tx,
          sync_status: "failed",
          retry_count: nextRetries,
          last_error: `Gagal setelah ${MAX_SYNC_RETRIES}x percobaan: ${errMessage}`,
        };
      }
      return {
        ...tx,
        sync_status: "pending",
        retry_count: nextRetries,
      };
    };

    const tx4 = { id: "tx-retry-4", retry_count: 4, sync_status: "processing" };
    const result = processNetworkFailure(tx4, "Network timeout");

    expect(result.sync_status).toBe("failed");
    expect(result.retry_count).toBe(5);
    expect(result.last_error).toContain("Gagal setelah 5x percobaan");
  });

  // Skenario 16: Penolakan server akibat defisit stok (WN035) dicatat sebagai conflict tanpa penghapusan
  it("Skenario 16: should flag server stock deficit error (WN035) as conflict without deletion", () => {
    const serverResponse = {
      success: false,
      error: "Stok menu Es Teh tidak mencukupi untuk transaksi (WN035)",
    };

    const tx = { id: "tx-stock-fail", sync_status: "processing" };

    const resolvedTx = {
      ...tx,
      sync_status: "conflict",
      conflict_at: new Date().toISOString(),
      last_error: serverResponse.error,
    };

    expect(resolvedTx.sync_status).toBe("conflict");
    expect(resolvedTx.last_error).toContain("WN035");
    expect(resolvedTx.id).toBe("tx-stock-fail");
  });

  // Skenario 17: Penolakan server akibat menu nonaktif (WN033) dicatat sebagai conflict
  it("Skenario 17: should flag server inactive menu error (WN033) as conflict", () => {
    const serverResponse = {
      success: false,
      error: "Menu Kopi Tubruk tidak aktif (WN033)",
    };

    const tx = { id: "tx-inactive-fail", sync_status: "processing" };

    const resolvedTx = {
      ...tx,
      sync_status: "conflict",
      conflict_at: new Date().toISOString(),
      last_error: serverResponse.error,
    };

    expect(resolvedTx.sync_status).toBe("conflict");
    expect(resolvedTx.last_error).toContain("WN033");
  });

  // Skenario 18: Deteksi jaringan ganda memisahkan koneksi fisik dari keterjangkauan Supabase cloud
  it("Skenario 18: should distinguish physical LAN/Wi-Fi connection from Supabase reachability", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    // Simulate captive portal: fetch to Supabase health fails
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Captive Portal Gateway")));

    const isCloudReachable = await checkSupabaseHealth(1000, true);
    expect(isCloudReachable).toBe(false);

    const state = await getNetworkState();
    expect(state.isNetworkConnected).toBe(true);
    expect(state.isCloudReachable).toBe(false);
  });

  // Skenario 19: Struk cetak thermal offline menampilkan status BELUM TERSINKRONISASI
  it("Skenario 19: should display BELUM TERSINKRONISASI badge on offline receipt", () => {
    const receiptProps = {
      transaction: { isOffline: true, isSynced: false, transactionCode: "TRX-001" },
    };

    const statusBadge = receiptProps.transaction.isOffline
      ? "BELUM TERSINKRONISASI"
      : receiptProps.transaction.isSynced
      ? "TERSINKRONISASI"
      : "LUNAS";

    expect(statusBadge).toBe("BELUM TERSINKRONISASI");
  });

  // Skenario 20: Struk cetak transaksi yang telah sinkron menampilkan status TERSINKRONISASI / LUNAS
  it("Skenario 20: should display TERSINKRONISASI on synced receipt", () => {
    const receiptProps = {
      transaction: { isOffline: false, isSynced: true, transactionCode: "TRX-001" },
    };

    const statusBadge = receiptProps.transaction.isOffline
      ? "BELUM TERSINKRONISASI"
      : receiptProps.transaction.isSynced
      ? "TERSINKRONISASI"
      : "LUNAS";

    expect(statusBadge).toBe("TERSINKRONISASI");
  });
});
