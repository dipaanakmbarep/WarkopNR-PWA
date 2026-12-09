/**
 * File ini dibuat untuk: Menyediakan lapisan persistensi IndexedDB lokal ("WarkopNR_POS_DB") untuk cache menu dan antrean transaksi offline.
 * Hubungan modul: Digunakan oleh sync-engine.js, use-network-sync.js, SyncQueueModal, dan CheckoutModal ketika mode offline aktif.
 */

const DB_NAME = "WarkopNR_POS_DB";
const DB_VERSION = 1;

/**
 * Meminta izin penyimpanan persisten (Persistent Storage) ke browser
 * untuk mencegah eviction otomatis oleh sistem operasi saat disk penuh.
 * @returns {Promise<boolean>}
 */
export async function requestPersistentStorage() {
  if (
    typeof navigator !== "undefined" &&
    navigator.storage &&
    typeof navigator.storage.persist === "function"
  ) {
    try {
      const isPersisted = await navigator.storage.persisted();
      if (!isPersisted) {
        return await navigator.storage.persist();
      }
      return true;
    } catch {
      // Tangani penolakan atau exception peramban secara aman tanpa crash
      return false;
    }
  }
  return false;
}

/**
 * Mengecek status persistensi penyimpanan browser
 * @returns {Promise<boolean>}
 */
export async function getStoragePersistenceStatus() {
  if (
    typeof navigator !== "undefined" &&
    navigator.storage &&
    typeof navigator.storage.persisted === "function"
  ) {
    try {
      return await navigator.storage.persisted();
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Membuka koneksi IndexedDB dengan inisialisasi Object Store
 * @returns {Promise<IDBDatabase>}
 */
export function openPOSDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB tidak didukung pada lingkungan ini."));
      return;
    }

    // Minta persistent storage di latar belakang tanpa memblokir koneksi DB
    requestPersistentStorage().catch(() => {});

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // 1. Object Store: menus
      if (!db.objectStoreNames.contains("menus")) {
        const menuStore = db.createObjectStore("menus", { keyPath: "id" });
        menuStore.createIndex("is_active", "is_active", { unique: false });
        menuStore.createIndex("name", "name", { unique: false });
      }

      // 2. Object Store: sync_queue
      if (!db.objectStoreNames.contains("sync_queue")) {
        const queueStore = db.createObjectStore("sync_queue", { keyPath: "transaction_id" });
        queueStore.createIndex("sync_status", "sync_status", { unique: false });
        queueStore.createIndex("created_at", "created_at", { unique: false });
        queueStore.createIndex("cashier_id", "cashier_id", { unique: false });
      }

      // 3. Object Store: sync_metadata
      if (!db.objectStoreNames.contains("sync_metadata")) {
        db.createObjectStore("sync_metadata", { keyPath: "key" });
      }
    };

    request.onsuccess = (event) => {
      resolve(event.target.result);
    };

    request.onerror = (event) => {
      reject(new Error(`Gagal membuka IndexedDB: ${event.target.error?.message}`));
    };
  });
}

/**
 * Menyimpan / memperbarui cache katalog menu dari Supabase ke IndexedDB
 * @param {Array<Object>} menusList
 * @returns {Promise<void>}
 */
export async function cacheMenus(menusList) {
  if (!Array.isArray(menusList)) return;
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(["menus", "sync_metadata"], "readwrite");
    const menuStore = tx.objectStore("menus");
    const metaStore = tx.objectStore("sync_metadata");
    const now = new Date().toISOString();

    for (const menu of menusList) {
      menuStore.put({
        id: menu.id,
        name: menu.name,
        description: menu.description || null,
        price: Number(menu.price),
        stock: Number(menu.stock),
        image_path: menu.image_path || null,
        is_active: menu.is_active,
        menu_variants: Array.isArray(menu.menu_variants)
          ? menu.menu_variants.map((v) => ({
              id: v.id,
              menu_id: v.menu_id || menu.id,
              name: v.name,
              price: Number(v.price),
              is_active: v.is_active,
            }))
          : [],
        cached_at: now,
      });
    }

    metaStore.put({
      key: "last_menu_sync",
      value: now,
      updated_at: now,
    });

    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(new Error(`Gagal menyimpan cache menu: ${e.target.error?.message}`));
  });
}

/**
 * Mengambil seluruh menu aktif yang tersimpan di IndexedDB
 * @returns {Promise<Array<Object>>}
 */
export async function getCachedMenus() {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("menus", "readonly");
    const store = tx.objectStore("menus");
    const request = store.getAll();

    request.onsuccess = () => {
      const items = request.result || [];
      const activeItems = items.filter((m) => m.is_active === true);
      resolve(activeItems);
    };

    request.onerror = (e) => reject(new Error(`Gagal membaca cache menu: ${e.target.error?.message}`));
  });
}

/**
 * Menyimpan transaksi kasir offline ke sync_queue dan memperbarui estimasi stok lokal
 * @param {Object} txData
 * @returns {Promise<Object>}
 */
export async function saveOfflineTransaction(txData) {
  const db = await openPOSDatabase();
  const now = new Date().toISOString();

  // Snapshot item terstruktur lengkap
  const snapshotItems = Array.isArray(txData.items)
    ? txData.items.map((it) => ({
        menu_id: it.menu_id,
        menu_name_snapshot: it.menu_name_snapshot || it.name || "Menu",
        variant_id: it.variant_id || null,
        variant_name_snapshot: it.variant_name_snapshot || null,
        quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_price ?? it.price ?? 0),
        notes: it.notes ? String(it.notes).trim().slice(0, 150) : null,
      }))
    : [];

  const record = {
    transaction_id: txData.transactionId,
    transaction_code: txData.transactionCode,
    transaction_time: txData.transactionTime || now,
    payment_method: txData.paymentMethod || "tunai",
    items_snapshot: snapshotItems,
    total_amount: Number(txData.totalAmount) || 0,
    cash_received: Number(txData.cashReceived) || Number(txData.totalAmount) || 0,
    change_amount: Number(txData.change) || 0,
    cashier_id:
      typeof txData.cashierId === "string" && txData.cashierId.trim().length > 0
        ? txData.cashierId.trim()
        : null,
    cashier_name: txData.cashierName || "Kasir",
    sync_status: "pending", // Standar Tahap 3B: 'pending' | 'processing' | 'synced' | 'conflict' | 'failed'
    retry_count: 0,
    next_retry_at: null,
    last_error: null,
    created_at: now,
    updated_at: now,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(["sync_queue", "menus"], "readwrite");
    const queueStore = tx.objectStore("sync_queue");
    const menuStore = tx.objectStore("menus");

    // 1. Simpan ke antrean sinkronisasi
    queueStore.put(record);

    // 2. Kurangi estimasi stok lokal agar kasir mengetahui sisa stok secara real-time
    for (const item of record.items_snapshot) {
      const getReq = menuStore.get(item.menu_id);
      getReq.onsuccess = () => {
        const cachedMenu = getReq.result;
        if (cachedMenu) {
          const currentStock = Number(cachedMenu.stock) || 0;
          const deductQty = Number(item.quantity) || 0;
          cachedMenu.stock = Math.max(0, currentStock - deductQty);
          menuStore.put(cachedMenu);
        }
      };
    }

    tx.oncomplete = () => resolve(record);
    tx.onerror = (e) => reject(new Error(`Gagal menyimpan transaksi offline: ${e.target.error?.message}`));
  });
}

/**
 * Memulihkan transaksi yang berstatus 'processing' / 'syncing' menjadi 'pending'
 * Dipanggil saat aplikasi diinisialisasi atau saat sync lock berhasil diperoleh untuk memulihkan record akibat crash/close peramban.
 * @returns {Promise<number>} Jumlah record yang dipulihkan
 */
export async function recoverSyncingTransactions() {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("sync_queue", "readwrite");
    const store = tx.objectStore("sync_queue");
    const req = store.getAll();

    let count = 0;

    req.onsuccess = () => {
      const allRecords = req.result || [];
      const strandedList = allRecords.filter(
        (item) => item.sync_status === "syncing" || item.sync_status === "processing"
      );
      count = strandedList.length;

      for (const item of strandedList) {
        // Pertahankan seluruh data asli dan pulihkan status ke pending
        store.put({
          ...item,
          sync_status: "pending",
          last_error: "Dipulihkan dari proses sinkronisasi yang terputus (crash recovery).",
          updated_at: new Date().toISOString(),
        });
      }
    };

    tx.oncomplete = () => resolve(count);
    tx.onerror = (e) => reject(new Error(`Gagal memulihkan status syncing: ${e.target.error?.message}`));
  });
}

/**
 * Mengambil transaksi yang memerlukan sinkronisasi ('pending' atau legacy 'pending_sync')
 * @param {string} [cashierId] Filter opsional identitas kasir aktif
 * @returns {Promise<Array<Object>>}
 */
export async function getPendingTransactions(cashierId = null) {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("sync_queue", "readonly");
    const store = tx.objectStore("sync_queue");
    const request = store.getAll();

    request.onsuccess = () => {
      let list = request.result || [];

      // Filter status pending (kompatibel 'pending' dan legacy 'pending_sync')
      list = list.filter(
        (item) => item.sync_status === "pending" || item.sync_status === "pending_sync"
      );

      // Filter identitas kasir jika diberikan
      if (cashierId) {
        list = list.filter((item) => item.cashier_id === cashierId);
      }

      // Filter item yang sedang dalam masa backoff penundaan
      const now = Date.now();
      list = list.filter((item) => {
        if (!item.next_retry_at) return true;
        const retryTime = new Date(item.next_retry_at).getTime();
        return isNaN(retryTime) || retryTime <= now;
      });

      // Urutkan transaksi pending berdasarkan created_at ASC (FIFO: First-In-First-Out)
      list.sort((a, b) => new Date(a.created_at || a.transaction_time) - new Date(b.created_at || b.transaction_time));
      resolve(list);
    };

    request.onerror = (e) => reject(new Error(`Gagal mengambil antrean pending: ${e.target.error?.message}`));
  });
}

/**
 * Mengambil riwayat antrean sinkronisasi
 * @param {string} [cashierId] Filter opsional identitas kasir aktif
 * @returns {Promise<Array<Object>>}
 */
export async function getAllQueueTransactions(cashierId = null) {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("sync_queue", "readonly");
    const store = tx.objectStore("sync_queue");
    const request = store.getAll();

    request.onsuccess = () => {
      let list = request.result || [];

      // Filter identitas kasir jika diberikan
      if (cashierId) {
        list = list.filter((item) => item.cashier_id === cashierId);
      }

      list.sort((a, b) => new Date(b.created_at || b.transaction_time) - new Date(a.created_at || a.transaction_time));
      resolve(list);
    };

    request.onerror = (e) => reject(new Error(`Gagal mengambil riwayat antrean: ${e.target.error?.message}`));
  });
}

/**
 * Memperbarui status transaksi pada antrean sinkronisasi
 * @param {string} transactionId
 * @param {Object} updates
 * @returns {Promise<void>}
 */
export async function updateQueueTransaction(transactionId, updates) {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("sync_queue", "readwrite");
    const store = tx.objectStore("sync_queue");
    const getReq = store.get(transactionId);

    getReq.onsuccess = () => {
      const existing = getReq.result;
      if (!existing) {
        reject(new Error(`Transaksi ID ${transactionId} tidak ditemukan di antrean.`));
        return;
      }

      const updated = {
        ...existing,
        ...updates,
        updated_at: new Date().toISOString(),
      };

      store.put(updated);
    };

    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(new Error(`Gagal memperbarui status antrean: ${e.target.error?.message}`));
  });
}

/**
 * Mengatur ulang transaksi berstatus 'failed' agar dapat dicoba kembali (manual retry)
 * Menggunakan UUID, kode, waktu, item snapshot, dan cashierId asli tanpa duplikasi.
 * @param {string} transactionId
 * @returns {Promise<void>}
 */
export async function retryQueueTransaction(transactionId) {
  return updateQueueTransaction(transactionId, {
    sync_status: "pending",
    retry_count: 0,
    next_retry_at: null,
    last_error: "Diminta untuk dicoba ulang secara manual oleh kasir.",
  });
}

/**
 * Mendapatkan ringkasan jumlah antrean transaksi
 * @param {string} [cashierId] Filter opsional identitas kasir aktif
 * @returns {Promise<{ pending: number, synced: number, conflict: number, failed: number, total: number, lastSync: string|null }>}
 */
export async function getQueueSummary(cashierId = null) {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(["sync_queue", "sync_metadata"], "readonly");
    const queueStore = tx.objectStore("sync_queue");
    const metaStore = tx.objectStore("sync_metadata");

    const reqQueue = queueStore.getAll();
    const reqMeta = metaStore.get("last_transaction_sync");

    tx.oncomplete = () => {
      let list = reqQueue.result || [];

      if (cashierId) {
        list = list.filter((item) => item.cashier_id === cashierId);
      }

      let pending = 0;
      let synced = 0;
      let conflict = 0;
      let failed = 0;

      for (const item of list) {
        if (
          item.sync_status === "pending" ||
          item.sync_status === "pending_sync" ||
          item.sync_status === "processing" ||
          item.sync_status === "syncing"
        ) {
          pending++;
        } else if (item.sync_status === "synced") {
          synced++;
        } else if (item.sync_status === "conflict") {
          conflict++;
        } else if (item.sync_status === "failed") {
          failed++;
        }
      }

      resolve({
        total: list.length,
        pending,
        synced,
        conflict,
        failed,
        lastSync: reqMeta.result?.value || null,
      });
    };

    tx.onerror = (e) => reject(new Error(`Gagal membaca ringkasan antrean: ${e.target.error?.message}`));
  });
}

/**
 * Mengambil metadata sinkronisasi
 * @param {string} key
 * @returns {Promise<any>}
 */
export async function getMetadata(key) {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("sync_metadata", "readonly");
    const store = tx.objectStore("sync_metadata");
    const req = store.get(key);

    req.onsuccess = () => resolve(req.result?.value || null);
    req.onerror = (e) => reject(new Error(`Gagal membaca metadata: ${e.target.error?.message}`));
  });
}

/**
 * Menyimpan metadata sinkronisasi
 * @param {string} key
 * @param {any} value
 * @returns {Promise<void>}
 */
export async function setMetadata(key, value) {
  const db = await openPOSDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction("sync_metadata", "readwrite");
    const store = tx.objectStore("sync_metadata");
    store.put({
      key,
      value,
      updated_at: new Date().toISOString(),
    });

    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(new Error(`Gagal menyimpan metadata: ${e.target.error?.message}`));
  });
}
