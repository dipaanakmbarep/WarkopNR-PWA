/**
 * File ini dibuat untuk: Menyediakan halaman /menu khusus Owner untuk mengelola katalog menu, varian harga, stok, dan status aktif.
 * Hubungan modul: Mengambil seluruh menu via getAllMenusForOwner (src/services/menu.js) dan meneruskannya ke MenuManager.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUserWithProfile } from "@/app/actions/auth";
import { getAllMenusForOwner } from "@/services/menu";
import { redirect } from "next/navigation";
import MenuManager from "@/components/menu/menu-manager";

export const metadata = {
  title: "Kelola Menu & Katalog | Warkop NR POS",
  description: "Pengelolaan hidangan, harga resmi, varian, dan stok menu Warkop NR.",
};

/**
 * Komponen async internal yang memvalidasi peran Owner lalu mengambil seluruh katalog menu beserta variannya.
 * @returns {Promise<JSX.Element>} Komponen MenuManager atau tampilan error jika query gagal.
 */
async function MenuContent() {
  await connection();
  const { user, profile } = await getCurrentUserWithProfile();

  if (!user) {
    redirect("/login");
  }

  // RBAC Server-Side: Hanya role Owner yang berhak membuka halaman Kelola Menu
  if (!profile || profile.role !== "owner") {
    redirect("/pos");
  }

  const { data: menus, error } = await getAllMenusForOwner();

  if (error) {
    return (
      <div className="p-8 text-center text-xs text-rose-800 rounded-2xl border border-rose-200 bg-rose-50 shadow-md">
        <p className="font-bold text-sm text-rose-900 mb-1">Gagal Memuat Katalog Menu</p>
        <p>{error}</p>
      </div>
    );
  }

  return <MenuManager initialMenus={menus || []} />;
}

/**
 * Kerangka loading sementara ketika data katalog menu Owner sedang diambil.
 * @returns {JSX.Element} Tampilan skeleton grid katalog menu.
 */
function MenuSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-20 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
        ))}
      </div>
      <div className="h-28 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-64 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
        ))}
      </div>
    </div>
  );
}

/**
 * Halaman rute /menu yang membungkus MenuContent dengan Suspense.
 * @returns {JSX.Element} Halaman pengelolaan menu Owner.
 */
export default function MenuManagementPage() {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <MenuContent />
    </Suspense>
  );
}
