"use client";

/**
 * File ini dibuat untuk: Mengelola daftar varian rasa/ukuran beserta harga spesifik pada sebuah menu milik Owner.
 * Hubungan modul: Dibuka oleh MenuManager dan memanggil Server Action manageVariantAction (RPC admin_manage_menu_variant).
 */

import { useState } from "react";
import { formatRupiah } from "@/lib/format";
import { manageVariantAction } from "@/app/actions/menu";
import Modal from "@/components/ui/modal";

/**
 * Modal CRUD varian menu (tambah varian baru, ubah nama/harga, aktif/nonaktifkan, atau hapus varian yang belum terpakai).
 * @param {object} props Status buka modal, objek menu induk, dan callback pembaruan daftar varian.
 * @returns {JSX.Element|null} Portal modal manajemen varian.
 */
export default function VariantManagerModal({
  isOpen,
  onClose,
  menu,
  onVariantsUpdated,
}) {
  const [variants, setVariants] = useState(menu?.menu_variants || []);
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");

  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  if (!isOpen || !menu) return null;

  const handleCreateVariant = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanName = newName.trim();
    if (!cleanName) {
      setErrorMessage("Nama varian wajib diisi.");
      return;
    }

    const numPrice = Number(newPrice);
    if (isNaN(numPrice) || numPrice <= 0) {
      setErrorMessage("Harga varian harus berupa angka lebih besar dari Rp 0.");
      return;
    }

    // Cek duplikasi nama varian lokal
    if (variants.some((v) => v.name.toLowerCase() === cleanName.toLowerCase())) {
      setErrorMessage(`Varian dengan nama "${cleanName}" sudah ada pada menu ini.`);
      return;
    }

    setIsLoading(true);
    try {
      const res = await manageVariantAction({
        action: "create",
        menuId: menu.id,
        name: cleanName,
        price: numPrice,
      });

      if (!res.success) {
        throw new Error(res.error || "Gagal membuat varian.");
      }

      const created = res.data?.variant;
      const updatedList = [...variants, created].sort((a, b) => a.price - b.price);
      setVariants(updatedList);
      onVariantsUpdated(menu.id, updatedList);

      setNewName("");
      setNewPrice("");
      setSuccessMessage(`Varian "${cleanName}" berhasil ditambahkan.`);
    } catch (err) {
      setErrorMessage(err.message || "Terjadi kesalahan saat menambahkan varian.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartEdit = (variant) => {
    setEditingVariantId(variant.id);
    setEditName(variant.name);
    setEditPrice(String(variant.price));
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleCancelEdit = () => {
    setEditingVariantId(null);
    setEditName("");
    setEditPrice("");
  };

  const handleSaveEdit = async (variantId) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanName = editName.trim();
    if (!cleanName) {
      setErrorMessage("Nama varian wajib diisi.");
      return;
    }

    const numPrice = Number(editPrice);
    if (isNaN(numPrice) || numPrice <= 0) {
      setErrorMessage("Harga varian harus berupa angka lebih besar dari Rp 0.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await manageVariantAction({
        action: "update",
        variantId,
        name: cleanName,
        price: numPrice,
      });

      if (!res.success) {
        throw new Error(res.error || "Gagal memperbarui varian.");
      }

      const updated = res.data?.variant;
      const updatedList = variants
        .map((v) => (v.id === variantId ? { ...v, ...updated } : v))
        .sort((a, b) => a.price - b.price);

      setVariants(updatedList);
      onVariantsUpdated(menu.id, updatedList);
      setEditingVariantId(null);
      setSuccessMessage(`Varian "${cleanName}" berhasil diperbarui.`);
    } catch (err) {
      setErrorMessage(err.message || "Gagal memperbarui varian.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (variant) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      const res = await manageVariantAction({
        action: "toggle_active",
        variantId: variant.id,
      });

      if (!res.success) {
        throw new Error(res.error || "Gagal mengubah status varian.");
      }

      const isNowActive = res.data?.is_active;
      const updatedList = variants.map((v) =>
        v.id === variant.id ? { ...v, is_active: isNowActive } : v
      );

      setVariants(updatedList);
      onVariantsUpdated(menu.id, updatedList);
      setSuccessMessage(
        `Varian "${variant.name}" ${isNowActive ? "diaktifkan" : "dinonaktifkan"}.`
      );
    } catch (err) {
      setErrorMessage(err.message || "Gagal mengubah status varian.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteVariant = async (variant) => {
    if (!window.confirm(`Yakin ingin menghapus varian "${variant.name}"?`)) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      const res = await manageVariantAction({
        action: "delete",
        variantId: variant.id,
      });

      if (!res.success) {
        throw new Error(res.error || "Gagal menghapus varian.");
      }

      const updatedList = variants.filter((v) => v.id !== variant.id);
      setVariants(updatedList);
      onVariantsUpdated(menu.id, updatedList);
      setSuccessMessage(`Varian "${variant.name}" berhasil dihapus.`);
    } catch (err) {
      setErrorMessage(err.message || "Gagal menghapus varian.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen && !!menu}
      onClose={onClose}
      backdropClassName="bg-[#2C1D11]/45 backdrop-blur-sm"
      ariaLabelledBy="variant-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white/95 backdrop-blur-2xl border border-[#DEB887] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-[#2C1D11] animate-modal-card"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#DEB887]/30 bg-white/90 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/50 flex items-center justify-center text-[#8B5E34] shadow-2xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <div>
              <h3 id="variant-modal-title" className="text-sm font-bold text-[#2C1D11] tracking-tight">
                Kelola Varian: {menu.name}
              </h3>
              <p className="text-xs text-[#6B4F35] font-mono">
                {variants.length} varian terdaftar • Harga dasar {formatRupiah(menu.price)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 rounded-xl bg-white text-[#6B4F35] hover:text-[#2C1D11] hover:bg-[#DEB887]/20 border border-[#DEB887]/50 transition-colors cursor-pointer shadow-xs"
            aria-label="Tutup modal varian"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2 shadow-2xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#DEB887] text-[#2C1D11] text-xs flex items-start gap-2 shadow-2xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#8B5E34] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>{successMessage}</span>
            </div>
          )}

          {/* Form Tambah Varian Baru */}
          <form onSubmit={handleCreateVariant} className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#DEB887]/40 space-y-3">
            <span className="text-[10px] uppercase font-bold text-[#6B4F35] tracking-wider block">
              + Tambah Varian Baru
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nama varian (cth: Panas, Dingin, Spesial)"
                  maxLength={100}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] placeholder-[#9A7D60] focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] font-mono placeholder-[#9A7D60] focus:outline-none focus:border-[#8B5E34] focus:ring-2 focus:ring-[#8B5E34]/25 text-xs"
                />
                <button
                  type="submit"
                  disabled={isLoading || !newName.trim() || !newPrice}
                  className="px-4 py-2 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] active:bg-[#5C3C1D] text-white font-bold text-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-xs"
                >
                  Tambah
                </button>
              </div>
            </div>
          </form>

          {/* Daftar Varian yang Ada */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-bold text-[#6B4F35] tracking-wider block">
              Daftar Varian ({variants.length})
            </span>

            {variants.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#6B4F35] rounded-xl border border-dashed border-[#DEB887]/40 bg-[#FAF6F0]">
                Menu ini belum memiliki varian. Pelanggan akan menggunakan harga dasar menu.
              </div>
            ) : (
              variants.map((v) => (
                <div
                  key={v.id}
                  className={`p-3 rounded-xl border transition-all ${
                    editingVariantId === v.id
                      ? "bg-[#FAF6F0] border-[#8B5E34] shadow-xs"
                      : v.is_active
                      ? "bg-[#FAF6F0] border border-[#DEB887]/40 shadow-2xs hover:border-[#DEB887]"
                      : "bg-white/60 border border-[#DEB887]/20 opacity-70"
                  }`}
                >
                  {editingVariantId === v.id ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Nama varian"
                          className="px-3 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] text-xs focus:outline-none focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34]"
                        />
                        <input
                          type="number"
                          min="100"
                          step="100"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          placeholder="Harga (Rp)"
                          className="px-3 py-1.5 rounded-xl bg-white border border-[#DEB887]/70 text-[#2C1D11] font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#8B5E34]/25 focus:border-[#8B5E34]"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={isLoading}
                          className="px-3 py-1 rounded-xl bg-white hover:bg-[#DEB887]/20 text-[#4A321F] border border-[#DEB887] font-semibold text-[11px] cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(v.id)}
                          disabled={isLoading}
                          className="px-3 py-1 rounded-xl bg-[#8B5E34] hover:bg-[#6F4824] text-white font-bold text-[11px] cursor-pointer shadow-xs"
                        >
                          Simpan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#2C1D11] text-xs">{v.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${
                              v.is_active
                                ? "bg-[#DEB887]/25 text-[#3B2616] border-[#DEB887]"
                                : "bg-[#FAF6F0] text-[#9A7D60] border-[#DEB887]/30"
                            }`}
                          >
                            {v.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>
                        <span className="text-[#8B5E34] font-mono font-bold text-xs mt-0.5 block">
                          {formatRupiah(v.price)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(v)}
                          disabled={isLoading}
                          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-colors cursor-pointer ${
                            v.is_active
                              ? "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200"
                              : "bg-white hover:bg-[#DEB887]/20 border border-[#DEB887] text-[#4A321F]"
                          }`}
                        >
                          {v.is_active ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(v)}
                          disabled={isLoading}
                          className="px-2.5 py-1 rounded-xl bg-white hover:bg-[#DEB887]/20 text-[#4A321F] font-semibold text-[10px] border border-[#DEB887] transition-colors cursor-pointer shadow-2xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVariant(v)}
                          disabled={isLoading}
                          className="p-1 rounded-xl text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                          title="Hapus varian"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
