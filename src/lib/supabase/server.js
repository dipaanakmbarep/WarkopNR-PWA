/**
 * File ini dibuat untuk: Membuat klien Supabase sisi server (Server Components & Server Actions) yang terikat pada cookie HTTP Next.js.
 * Hubungan modul: Digunakan oleh seluruh Server Actions (src/app/actions/*) dan Services (src/services/*) untuk menjalankan query berotorisasi RLS.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseGlobalHeaders } from "./tunnel";

/**
 * Membangun instance Supabase Server Client untuk satu siklus request Next.js menggunakan store cookies().
 * @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} Klien Supabase terautentikasi sesi cookie.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const tunnelHeaders = getSupabaseGlobalHeaders(supabaseUrl);

  return createServerClient(
    supabaseUrl,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Dipanggil dari Server Component; refresh session ditangani oleh proxy.js
          }
        },
      },
      ...(tunnelHeaders ? { global: { headers: tunnelHeaders } } : {}),
    }
  );
}

