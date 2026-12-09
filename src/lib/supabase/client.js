/**
 * File ini dibuat untuk: Membuat singleton browser client Supabase untuk komponen client (upload gambar, cek health, sinkronisasi).
 * Hubungan modul: Dipanggil oleh MenuFormModal, CheckoutModal, sync-engine.js, dan uji autentikasi client-side.
 */

import { createBrowserClient } from "@supabase/ssr";

let clientInstance = null;

/**
 * Mengembalikan instance singleton Supabase Browser Client agar sesi client konsisten di seluruh tab aktif.
 * @returns {import("@supabase/supabase-js").SupabaseClient} Instance klien Supabase sisi peramban.
 */
export function createClient() {
  if (clientInstance) {
    return clientInstance;
  }

  clientInstance = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return clientInstance;
}

