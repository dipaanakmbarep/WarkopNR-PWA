/**
 * File ini dibuat untuk: Menjadi pintu gerbang Next.js Proxy yang meneruskan penyegaran sesi Supabase pada setiap permintaan halaman.
 * Hubungan modul: Dipanggil otomatis oleh runtime Next.js dan mendelegasikan logika ke updateSession di src/lib/supabase/proxy.js.
 */

import { updateSession } from "@/lib/supabase/proxy";

/**
 * Fungsi proxy Next.js untuk memperbarui sesi dan menjaga proteksi rute terautentikasi.
 * @param {import("next/server").NextRequest} request Objek permintaan HTTP masuk.
 * @returns {Promise<import("next/server").NextResponse>} Respons dengan cookie sesi terbaru atau redirect ke /login.
 */
export async function proxy(request) {
  return await updateSession(request);
}

/**
 * Konfigurasi matcher rute yang dicegat oleh proxy auth (mengecualikan aset statis dan file PWA).
 */
export const config = {
  matcher: [
    /*
     * Mengecualikan file statis, Service Worker, manifest PWA, dan aset gambar dari proxy auth
     */
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.json|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

