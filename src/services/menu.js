/**
 * File ini dibuat untuk: Menyediakan layanan pembacaan katalog menu dan varian dari database Supabase untuk terminal POS dan manajemen Owner.
 * Hubungan modul: Dipanggil oleh halaman /pos (getActiveMenus) dan halaman /menu (getAllMenusForOwner) terhadap tabel menus & menu_variants.
 */

import { createClient } from "@/lib/supabase/server";
import { logAppError } from "@/lib/utils/logger";

/**
 * Mengambil katalog menu aktif dari database Supabase beserta varian aktifnya.
 * Mengikuti skema tabel public.menus dan public.menu_variants aktual:
 * - menus: id, name, description, price, stock, image_path, is_active
 * - menu_variants: id, menu_id, name, price, is_active
 * @returns {Promise<{ data: Array<object>|null, error: string|null }>} Daftar menu aktif beserta variannya.
 */
export async function getActiveMenus() {
  const supabase = await createClient();

  const { data: menus, error } = await supabase
    .from("menus")
    .select("id, name, category, description, price, stock, image_path, is_active, menu_variants(id, name, price, is_active)")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    logAppError("services/menu/getActiveMenus", error, "Periksa koneksi database atau RLS tabel menus.");
    return { data: null, error: error.message };
  }

  // Sanitasi data: pastikan hanya varian aktif yang disertakan
  const sanitized = (Array.isArray(menus) ? menus : []).map((m) => ({
    ...m,
    menu_variants: Array.isArray(m.menu_variants)
      ? m.menu_variants.filter((v) => v.is_active)
      : [],
  }));

  return {
    data: sanitized,
    error: null,
  };
}

/**
 * Mengambil SELURUH katalog menu (aktif maupun nonaktif) beserta seluruh variannya untuk Owner.
 * Hanya dapat dipanggil oleh Owner yang terautentikasi (dilindungi RLS menus_select_policy).
 */
export async function getAllMenusForOwner() {
  const supabase = await createClient();

  const { data: menus, error } = await supabase
    .from("menus")
    .select("id, name, category, description, price, stock, image_path, is_active, menu_variants(id, name, price, is_active)")
    .order("name", { ascending: true });

  if (error) {
    logAppError("services/menu/getAllMenusForOwner", error, "Pastikan user memiliki role owner dan database aktif.");
    return { data: null, error: error.message };
  }

  const sanitized = (Array.isArray(menus) ? menus : []).map((m) => ({
    ...m,
    menu_variants: Array.isArray(m.menu_variants)
      ? m.menu_variants.sort((a, b) => a.price - b.price)
      : [],
  }));

  return {
    data: sanitized,
    error: null,
  };
}
