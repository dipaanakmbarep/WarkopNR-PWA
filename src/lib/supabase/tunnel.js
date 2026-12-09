/**
 * File ini dibuat untuk: Menyediakan helper tunggal (DRY) yang mendeteksi URL Supabase berbasis localtunnel (`.loca.lt`) dan menyuntikkan header bypass halaman peringatan.
 * Hubungan modul: Digunakan oleh client.js, server.js, proxy.js, dan network.js saat menginisialisasi klien atau memeriksa health Supabase.
 */

/**
 * Mengembalikan header HTTP `bypass-tunnel-reminder` apabila URL Supabase memakai domain `.loca.lt`.
 * Mencegah localtunnel mengembalikan halaman HTML pengingat yang merusak parsing JSON Auth/PostgREST.
 * @param {string|undefined} supabaseUrl URL target endpoint Supabase.
 * @returns {Record<string, string>|undefined} Objek header bypass jika URL mengandung `.loca.lt`, atau undefined.
 */
export function getSupabaseGlobalHeaders(supabaseUrl) {
  if (typeof supabaseUrl === "string" && supabaseUrl.toLowerCase().includes(".loca.lt")) {
    return {
      "bypass-tunnel-reminder": "true",
    };
  }
  return undefined;
}
