/**
 * File ini dibuat untuk: Membuat singleton browser client Supabase untuk komponen client (upload gambar, cek health, sinkronisasi).
 * Hubungan modul: Dipanggil oleh MenuFormModal, CheckoutModal, sync-engine.js, dan uji autentikasi client-side.
 */

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseGlobalHeaders } from "./tunnel";

let clientInstance = null;

/**
 * Mengembalikan instance singleton Supabase Browser Client agar sesi client konsisten di seluruh tab aktif.
 * @returns {import("@supabase/supabase-js").SupabaseClient} Instance klien Supabase sisi peramban.
 */
export function createClient() {
  if (clientInstance) {
    return clientInstance;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const tunnelHeaders = getSupabaseGlobalHeaders(supabaseUrl);

  clientInstance = createBrowserClient(
    supabaseUrl,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    tunnelHeaders ? { global: { headers: tunnelHeaders } } : undefined
  );

  return clientInstance;
}

