"use server";

/**
 * File ini dibuat untuk: Mengelola seluruh operasi tulis katalog menu, stok fisik, dan varian produk khusus peran Owner.
 * Hubungan modul: Dipanggil oleh MenuManager, MenuFormModal, dan VariantManagerModal; menulis ke tabel menus serta RPC admin_adjust_menu_stock dan admin_manage_menu_variant.
 */

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { POS_CATEGORIES } from "@/lib/constants/categories";
import { logAppError } from "@/lib/utils/logger";

const VALID_CATEGORY_SLUGS = new Set(POS_CATEGORIES.map((c) => c.id));

/**
 * Helper internal untuk memverifikasi bahwa pemanggil adalah Owner aktif pada tabel profiles.
 * @param {object} supabase Instance klien Supabase server.
 * @returns {Promise<{ error: string|null, user: object|null, profile?: object }>} Status akses Owner.
 */
async function verifyOwnerAccess(supabase) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Sesi telah berakhir. Silakan login kembali.", user: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "owner" || profile.is_active === false) {
    return { error: "Akses ditolak: Hanya Owner yang berhak mengelola menu dan katalog.", user: null };
  }

  return { error: null, user, profile };
}

/**
 * Server Action: Tambah Menu Baru (Owner Only)
 */
export async function createMenuAction(payload) {
  try {
    const supabase = await createClient();
    const { error: accessError } = await verifyOwnerAccess(supabase);
    if (accessError) return { success: false, error: accessError };

    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const category = typeof payload.category === "string" ? payload.category.trim() : "";
    const description = typeof payload.description === "string" ? payload.description.trim() : null;
    const price = Number(payload.price);
    const rawStock = payload.stock !== undefined ? payload.stock : 0;
    const stock = Number(rawStock);
    const imagePath = typeof payload.image_path === "string" ? payload.image_path.trim() : null;
    const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : true;

    // Validasi input
    if (!name || name.length === 0) {
      return { success: false, error: "Nama menu wajib diisi." };
    }
    if (name.length > 100) {
      return { success: false, error: "Nama menu tidak boleh lebih dari 100 karakter." };
    }
    if (!category || !VALID_CATEGORY_SLUGS.has(category)) {
      return { success: false, error: "Kategori menu wajib dipilih sesuai daftar kategori resmi." };
    }
    if (description && description.length > 255) {
      return { success: false, error: "Deskripsi menu tidak boleh lebih dari 255 karakter." };
    }
    if (
      payload.price === "" ||
      payload.price === null ||
      payload.price === undefined ||
      Number.isNaN(price) ||
      price < 0 ||
      price > 999999999
    ) {
      return { success: false, error: "Harga menu harus berupa angka valid minimal Rp 0." };
    }
    if (rawStock === "" || rawStock === null || !Number.isInteger(stock) || stock < 0) {
      return { success: false, error: "Stok menu harus berupa bilangan bulat minimal 0." };
    }

    const { data: newMenu, error: insertError } = await supabase
      .from("menus")
      .insert({
        name,
        category,
        description: description || null,
        price,
        stock,
        image_path: imagePath || null,
        is_active: isActive,
      })
      .select("id, name, category, description, price, stock, image_path, is_active")
      .single();

    if (insertError) {
      logAppError("actions/menu/createMenuAction", insertError, "Periksa validasi data menu dan RLS.");
      return { success: false, error: `Gagal menambahkan menu: ${insertError.message}` };
    }

    revalidatePath("/menu");
    revalidatePath("/pos");

    return {
      success: true,
      menu: { ...newMenu, menu_variants: [] },
    };
  } catch (err) {
    logAppError("actions/menu/createMenuAction", err, "Periksa koneksi database saat membuat menu.");
    return { success: false, error: err.message || "Terjadi kesalahan internal saat membuat menu." };
  }
}

/**
 * Server Action: Ubah Data Menu (Owner Only)
 */
export async function updateMenuAction(payload) {
  try {
    const supabase = await createClient();
    const { error: accessError } = await verifyOwnerAccess(supabase);
    if (accessError) return { success: false, error: accessError };

    const id = payload.id;
    if (!id || typeof id !== "string") {
      return { success: false, error: "ID menu tidak valid." };
    }

    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const category = typeof payload.category === "string" ? payload.category.trim() : "";
    const description = typeof payload.description === "string" ? payload.description.trim() : null;
    const price = Number(payload.price);
    const rawStock = payload.stock !== undefined ? payload.stock : 0;
    const stock = Number(rawStock);
    const imagePath = payload.image_path !== undefined ? (payload.image_path ? String(payload.image_path).trim() : null) : undefined;
    const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : undefined;

    if (!name || name.length === 0) {
      return { success: false, error: "Nama menu wajib diisi." };
    }
    if (name.length > 100) {
      return { success: false, error: "Nama menu tidak boleh lebih dari 100 karakter." };
    }
    if (!category || !VALID_CATEGORY_SLUGS.has(category)) {
      return { success: false, error: "Kategori menu wajib dipilih sesuai daftar kategori resmi." };
    }
    if (description && description.length > 255) {
      return { success: false, error: "Deskripsi menu tidak boleh lebih dari 255 karakter." };
    }
    if (
      payload.price === "" ||
      payload.price === null ||
      payload.price === undefined ||
      Number.isNaN(price) ||
      price < 0 ||
      price > 999999999
    ) {
      return { success: false, error: "Harga menu harus berupa angka valid minimal Rp 0." };
    }
    if (rawStock === "" || rawStock === null || !Number.isInteger(stock) || stock < 0) {
      return { success: false, error: "Stok menu harus berupa bilangan bulat minimal 0." };
    }

    const updateFields = {
      name,
      category,
      description: description || null,
      price,
      stock,
    };

    if (imagePath !== undefined) {
      updateFields.image_path = imagePath;
    }
    if (isActive !== undefined) {
      updateFields.is_active = isActive;
    }

    const { data: updatedMenu, error: updateError } = await supabase
      .from("menus")
      .update(updateFields)
      .eq("id", id)
      .select("id, name, category, description, price, stock, image_path, is_active")
      .single();

    if (updateError) {
      logAppError("actions/menu/updateMenuAction", updateError, "Periksa validasi data dan ID menu.");
      return { success: false, error: `Gagal memperbarui menu: ${updateError.message}` };
    }

    revalidatePath("/menu");
    revalidatePath("/pos");

    return {
      success: true,
      menu: updatedMenu,
    };
  } catch (err) {
    logAppError("actions/menu/updateMenuAction", err, "Periksa koneksi database saat memperbarui menu.");
    return { success: false, error: err.message || "Terjadi kesalahan internal saat memperbarui menu." };
  }
}

/**
 * Server Action: Aktifkan / Nonaktifkan Status Menu (Owner Only)
 */
export async function toggleMenuStatusAction(menuId) {
  try {
    const supabase = await createClient();
    const { error: accessError } = await verifyOwnerAccess(supabase);
    if (accessError) return { success: false, error: accessError };

    if (!menuId || typeof menuId !== "string") {
      return { success: false, error: "ID menu tidak valid." };
    }

    // Ambil status saat ini
    const { data: currentMenu, error: fetchError } = await supabase
      .from("menus")
      .select("is_active")
      .eq("id", menuId)
      .single();

    if (fetchError || !currentMenu) {
      return { success: false, error: "Menu tidak ditemukan." };
    }

    const newStatus = !currentMenu.is_active;

    const { error: updateError } = await supabase
      .from("menus")
      .update({
        is_active: newStatus,
      })
      .eq("id", menuId);

    if (updateError) {
      logAppError("actions/menu/toggleMenuStatusAction", updateError, "Periksa RLS dan status menu.");
      return { success: false, error: `Gagal mengubah status menu: ${updateError.message}` };
    }

    revalidatePath("/menu");
    revalidatePath("/pos");

    return {
      success: true,
      is_active: newStatus,
    };
  } catch (err) {
    logAppError("actions/menu/toggleMenuStatusAction", err, "Periksa koneksi database saat mengubah status menu.");
    return { success: false, error: err.message || "Terjadi kesalahan internal saat mengubah status menu." };
  }
}

/**
 * Server Action: Penyesuaian Cepat Stok Menu (+/-) via RPC atomik admin_adjust_menu_stock (Owner Only)
 */
export async function updateMenuStockAction(menuId, delta) {
  try {
    const supabase = await createClient();
    const { error: accessError } = await verifyOwnerAccess(supabase);
    if (accessError) return { success: false, error: accessError };

    if (!menuId || typeof menuId !== "string") {
      return { success: false, error: "ID menu tidak valid." };
    }

    const parsedDelta = parseInt(delta, 10);
    if (isNaN(parsedDelta) || parsedDelta === 0) {
      return { success: false, error: "Nilai perubahan stok (delta) tidak valid." };
    }

    const { data: rpcResult, error: rpcError } = await supabase.rpc("admin_adjust_menu_stock", {
      p_menu_id: menuId,
      p_delta: parsedDelta,
    });

    if (rpcError) {
      logAppError("actions/menu/updateMenuStockAction", rpcError, "Periksa RPC admin_adjust_menu_stock dan stok menu.");
      return { success: false, error: rpcError.message || "Gagal memperbarui stok menu." };
    }

    revalidatePath("/menu");
    revalidatePath("/pos");

    return { success: true, stock: rpcResult?.stock };
  } catch (err) {
    logAppError("actions/menu/updateMenuStockAction", err, "Periksa koneksi database saat memperbarui stok.");
    return { success: false, error: err.message || "Terjadi kesalahan internal saat memperbarui stok." };
  }
}

/**
 * Server Action: Kelola Varian Menu via RPC admin_manage_menu_variant (Owner Only)
 * Mendukung aksi: 'create' | 'update' | 'toggle_active' | 'delete'
 */
export async function manageVariantAction({ action, menuId, variantId, name, price, isActive }) {
  try {
    const supabase = await createClient();
    const { error: accessError } = await verifyOwnerAccess(supabase);
    if (accessError) return { success: false, error: accessError };

    if (!menuId || typeof menuId !== "string") {
      return { success: false, error: "menuId wajib diisi." };
    }

    const validActions = ["create", "update", "toggle_active", "delete"];
    if (!validActions.includes(action)) {
      return { success: false, error: `Aksi varian tidak valid: ${action}` };
    }

    // Eksekusi RPC admin_manage_menu_variant
    const { data: rpcResult, error: rpcError } = await supabase.rpc("admin_manage_menu_variant", {
      p_action: action,
      p_menu_id: menuId,
      p_variant_id: variantId || null,
      p_name: name ? String(name).trim() : null,
      p_price: price !== undefined && price !== null ? Number(price) : null,
      p_is_active: isActive !== undefined && isActive !== null ? Boolean(isActive) : null,
    });

    if (rpcError) {
      logAppError("actions/menu/manageVariantAction", rpcError, "Periksa RPC admin_manage_menu_variant.");
      return {
        success: false,
        error: rpcError.message || "Gagal mengelola varian menu pada database.",
      };
    }

    revalidatePath("/menu");
    revalidatePath("/pos");

    return {
      success: true,
      data: rpcResult,
    };
  } catch (err) {
    logAppError("actions/menu/manageVariantAction", err, "Periksa koneksi database saat mengelola varian.");
    return { success: false, error: err.message || "Terjadi kesalahan internal saat mengelola varian." };
  }
}

