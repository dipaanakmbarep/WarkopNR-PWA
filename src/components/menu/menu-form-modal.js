"use client";

/**
 * File ini dibuat untuk: Menyediakan form modal tambah/edit 7 data utama menu (nama, kategori slug, harga, stok, deskripsi, foto, status).
 * Hubungan modul: Dibuka oleh MenuManager, memanggil createMenuAction/updateMenuAction (src/app/actions/menu.js), serta mengunggah foto ke bucket menu-images.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { createMenuAction, updateMenuAction } from "@/app/actions/menu";
import { POS_CATEGORIES, getMenuCategory } from "@/lib/constants/categories";
import { createClient } from "@/lib/supabase/client";
import { logAppError } from "@/lib/utils/logger";
import Modal from "@/components/ui/modal";
import StatusFeedbackModal from "@/components/ui/status-feedback-modal";

/**
 * Mengubah path relatif foto menu di bucket menu-images menjadi URL publik siap tampil.
 * @param {string|null} imagePath Path objek storage atau URL lengkap.
 * @returns {string|null} URL gambar publik atau null jika belum tersedia.
 */
function getMenuPublicImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;
  return `${baseUrl.replace(/\/+$/, "")}/storage/v1/object/public/menu-images/${imagePath}`;
}

/**
 * Komponen isi formulir tambah/edit menu yang menampung state field, pratinjau gambar, dan submit ke server.
 * @param {object} props Objek menu (jika mode edit), status isEdit, dan callback hasil simpan.
 * @returns {JSX.Element} Formulir isian data produk menu.
 */
function MenuFormContent({ menu, isEdit, onClose, onSaved, onSuccess }) {
  const initialCategory = POS_CATEGORIES.some((c) => c.id === menu?.category)
    ? menu.category
    : menu
      ? getMenuCategory(menu)
      : POS_CATEGORIES[0].id;

  const [name, setName] = useState(menu?.name || "");
  const [category, setCategory] = useState(initialCategory);
  const [description, setDescription] = useState(menu?.description || "");
  const [price, setPrice] = useState(
    menu?.price !== undefined && menu?.price !== null ? String(Number(menu.price)) : ""
  );
  const [stock, setStock] = useState(
    menu?.stock !== undefined && menu?.stock !== null ? String(menu.stock) : "0"
  );
  const [isActive, setIsActive] = useState(
    menu?.is_active !== undefined ? Boolean(menu.is_active) : true
  );

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(getMenuPublicImageUrl(menu?.image_path));
  const [imageRemoved, setImageRemoved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [errorModalMessage, setErrorModalMessage] = useState(null);

  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const revokeObjectPreview = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar (JPG, PNG, WebP)");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 2MB");
      return;
    }

    revokeObjectPreview();
    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;

    setImageFile(file);
    setImagePreview(previewUrl);
    setImageRemoved(false);
    setError(null);
  };

  const handleRemoveImage = () => {
    revokeObjectPreview();
    setImageFile(null);
    setImagePreview(null);
    setImageRemoved(true);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Nama menu wajib diisi");
      return;
    }
    if (trimmedName.length > 100) {
      setError("Nama menu maksimal 100 karakter");
      return;
    }

    if (!category || !POS_CATEGORIES.some((c) => c.id === category)) {
      setError("Kategori menu wajib dipilih");
      return;
    }

    const trimmedDescription = description.trim();
    if (trimmedDescription.length > 255) {
      setError("Deskripsi menu maksimal 255 karakter");
      return;
    }

    const numPrice = Number(price);
    if (price === "" || Number.isNaN(numPrice) || numPrice < 0 || numPrice > 999999999) {
      setError("Harga harus berupa angka valid minimal Rp 0");
      return;
    }

    const numStock = Number(stock);
    if (stock === "" || !Number.isInteger(numStock) || numStock < 0) {
      setError("Stok harus berupa bilangan bulat minimal 0");
      return;
    }

    setIsSubmitting(true);

    const supabase = createClient();
    const previousImagePath = menu?.image_path || null;
    let uploadedNewPath = null;

    try {
      let finalImagePath = previousImagePath;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const fileName = `menu_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("menu-images")
          .upload(fileName, imageFile, {
            contentType: imageFile.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Gagal mengunggah foto menu: ${uploadError.message}`);
        }
        uploadedNewPath = fileName;
        finalImagePath = fileName;
      } else if (imageRemoved) {
        finalImagePath = null;
      }

      const payload = {
        name: trimmedName,
        category,
        description: trimmedDescription || null,
        price: numPrice,
        stock: numStock,
        image_path: finalImagePath,
        is_active: isActive,
      };

      const res = isEdit
        ? await updateMenuAction({ id: menu.id, ...payload })
        : await createMenuAction(payload);

      if (!res?.success) {
        if (uploadedNewPath) {
          await supabase.storage.from("menu-images").remove([uploadedNewPath]);
        }
        throw new Error(res?.error || "Gagal menyimpan menu");
      }

      if (
        isEdit &&
        previousImagePath &&
        previousImagePath !== finalImagePath &&
        !previousImagePath.startsWith("http")
      ) {
        await supabase.storage.from("menu-images").remove([previousImagePath]);
      }

      const doneCallback = onSaved || onSuccess;
      if (doneCallback) {
        doneCallback(res.menu);
      }
      onClose();
    } catch (err) {
      logAppError("MenuFormModal/handleSubmit", err);
      const errMsg = err.message || "Terjadi kesalahan saat menyimpan menu";
      setError(errMsg);
      setErrorModalMessage(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4 text-[#2C1D11]">
      {error && (
        <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Gambar Menu */}
      <div>
        <label className="block text-xs font-semibold text-[#6B4F35] uppercase tracking-wider mb-2">
          Foto Menu
        </label>
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20 bg-[#FAF6F0] rounded-xl border border-[#DEB887]/40 overflow-hidden flex items-center justify-center shrink-0">
            {imagePreview ? (
              <Image
                src={imagePreview}
                alt="Preview"
                fill
                sizes="80px"
                className="object-cover"
                unoptimized
              />
            ) : (
              <svg className="w-6 h-6 text-[#9A7D60]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            )}
          </div>
          <div className="flex-1">
            <input
              ref={fileInputRef}
              type="file"
              id="menu-image-input"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageChange}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="menu-image-input"
                className="inline-block px-3.5 py-1.5 border border-[#DEB887] rounded-xl text-xs font-semibold text-[#4A321F] bg-white hover:bg-[#DEB887]/20 cursor-pointer transition shadow-2xs"
              >
                {imagePreview ? "Ganti Foto" : "Unggah Foto"}
              </label>
              {imagePreview && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="px-3 py-1.5 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 cursor-pointer transition"
                >
                  Hapus Foto
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#9A7D60] mt-1">PNG, JPG, WebP maks. 2MB</p>
          </div>
        </div>
      </div>

      {/* Nama Menu */}
      <div>
        <label htmlFor="menu-name-input" className="block text-xs font-semibold text-[#6B4F35] uppercase tracking-wider mb-1">
          Nama Menu <span className="text-rose-600">*</span>
        </label>
        <input
          id="menu-name-input"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Kopi Susu Aren"
          className="w-full px-3.5 py-2.5 bg-white border border-[#DEB887]/70 rounded-xl text-xs text-[#2C1D11] placeholder-[#9A7D60] focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34] focus:outline-none transition-colors"
          required
        />
      </div>

      {/* Kategori Menu */}
      <div>
        <label htmlFor="menu-category-select" className="block text-xs font-semibold text-[#6B4F35] uppercase tracking-wider mb-1">
          Kategori Menu <span className="text-rose-600">*</span>
        </label>
        <select
          id="menu-category-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-3.5 py-2.5 bg-white border border-[#DEB887]/70 rounded-xl text-xs font-semibold text-[#2C1D11] focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34] focus:outline-none transition-colors cursor-pointer"
          required
        >
          {POS_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Deskripsi Menu */}
      <div>
        <label htmlFor="menu-description-input" className="block text-xs font-semibold text-[#6B4F35] uppercase tracking-wider mb-1">
          Deskripsi (Opsional)
        </label>
        <textarea
          id="menu-description-input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Deskripsi singkat mengenai menu ini..."
          rows={2}
          className="w-full px-3.5 py-2.5 bg-white border border-[#DEB887]/70 rounded-xl text-xs text-[#2C1D11] placeholder-[#9A7D60] focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34] focus:outline-none transition-colors"
        />
      </div>

      {/* Harga & Stok */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="menu-price-input" className="block text-xs font-semibold text-[#6B4F35] uppercase tracking-wider mb-1">
            Harga Dasar (Rp) <span className="text-rose-600">*</span>
          </label>
          <input
            id="menu-price-input"
            type="number"
            min="0"
            step="1"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Contoh: 10000"
            className="w-full px-3.5 py-2.5 bg-white border border-[#DEB887]/70 rounded-xl text-xs font-mono text-[#2C1D11] placeholder-[#9A7D60] focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34] focus:outline-none transition-colors"
            required
          />
        </div>

        <div>
          <label htmlFor="menu-stock-input" className="block text-xs font-semibold text-[#6B4F35] uppercase tracking-wider mb-1">
            Stok Tersedia <span className="text-rose-600">*</span>
          </label>
          <input
            id="menu-stock-input"
            type="number"
            min="0"
            step="1"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            placeholder="0"
            className="w-full px-3.5 py-2.5 bg-white border border-[#DEB887]/70 rounded-xl text-xs font-mono text-[#2C1D11] focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34] focus:outline-none transition-colors"
            required
          />
        </div>
      </div>

      {/* Status Aktif */}
      <div className="flex items-center justify-between p-3.5 bg-[#FAF6F0] rounded-xl border border-[#DEB887]/40">
        <div>
          <label htmlFor="menu-active-checkbox" className="text-xs font-bold text-[#2C1D11] cursor-pointer">
            Status Menu Aktif
          </label>
          <p className="text-[11px] text-[#6B4F35]">Menu nonaktif tidak akan tampil di POS</p>
        </div>
        <input
          id="menu-active-checkbox"
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="w-4 h-4 text-[#8B5E34] rounded border-[#DEB887]/50 focus:ring-[#8B5E34] cursor-pointer accent-[#8B5E34]"
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2.5 pt-4 border-t border-[#DEB887]/30">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-[#4A321F] bg-white border border-[#DEB887] rounded-xl hover:bg-[#DEB887]/20 transition cursor-pointer shadow-2xs"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#8B5E34] rounded-xl hover:bg-[#6F4824] active:bg-[#5C3C1D] disabled:opacity-50 transition shadow-xs cursor-pointer"
        >
          {isSubmitting && (
            <svg className="w-3.5 h-3.5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
            </svg>
          )}
          {isEdit ? "Simpan Perubahan" : "Tambah Menu"}
        </button>
      </div>

      <StatusFeedbackModal
        isOpen={Boolean(errorModalMessage)}
        type="error"
        title="Gagal Menyimpan Menu"
        description={errorModalMessage}
        actionLabel="Perbaiki"
        onClose={() => setErrorModalMessage(null)}
      />
    </form>
  );
}

/**
 * Komponen wrapper Modal untuk membungkus MenuFormContent agar ter-mount dengan key unik per menu.
 * @param {object} props Status modal terbuka, objek menu opsional, dan callback onClose/onSaved/onSuccess.
 * @returns {JSX.Element|null} Portal modal form menu.
 */
export default function MenuFormModal({ isOpen, onClose, menu = null, onSaved, onSuccess }) {
  if (!isOpen) return null;

  const isEdit = Boolean(menu?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      backdropClassName="bg-[#2C1D11]/45 backdrop-blur-sm"
    >
      <div className="bg-white/95 backdrop-blur-2xl rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-[#DEB887] animate-modal-card text-[#2C1D11]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DEB887]/30 bg-white/90 backdrop-blur-md sticky top-0 z-10">
          <h2 className="text-base font-bold text-[#2C1D11] tracking-tight">
            {isEdit ? "Edit Menu" : "Tambah Menu Baru"}
          </h2>
          <button
            type="button"
            aria-label="Tutup modal menu"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-transparent hover:border-[#DEB887]/50 transition cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <MenuFormContent
          key={menu?.id || "new"}
          menu={menu}
          isEdit={isEdit}
          onClose={onClose}
          onSaved={onSaved}
          onSuccess={onSuccess}
        />
      </div>
    </Modal>
  );
}
