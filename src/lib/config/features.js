/**
 * File ini dibuat untuk: Menyimpan Feature Flag global yang mengontrol visibilitas mode Offline-Sync pada antarmuka publik.
 * Hubungan modul: Dibaca oleh POSLayout, CheckoutModal, ServiceWorkerRegister, SystemSyncInfo, AppSidebar, dan useNetworkSync.
 */
export const ENABLE_OFFLINE_SYNC =
  process.env.NEXT_PUBLIC_ENABLE_OFFLINE_SYNC === "true";
