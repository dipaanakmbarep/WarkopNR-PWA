/**
 * File ini dibuat untuk: Menyediakan halaman /transaksi khusus Owner untuk mengaudit seluruh riwayat transaksi, uang tunai/kembalian, dan bukti QRIS.
 * Hubungan modul: Memanggil getAllTransactions (src/app/actions/transaction.js) dan meneruskannya ke komponen TransactionsView.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUserWithProfile } from "@/app/actions/auth";
import { getAllTransactions } from "@/app/actions/transaction";
import { redirect } from "next/navigation";
import TransactionsView from "@/components/transactions/transactions-view";

export const metadata = {
  title: "Semua Transaksi — Warkop NR POS",
  description: "Daftar riwayat seluruh transaksi penjualan dan bukti QRIS warkop",
};

/**
 * Komponen async internal yang menegakkan RBAC Owner lalu mengambil riwayat transaksi lengkap beserta Signed URL QRIS.
 * @returns {Promise<JSX.Element>} Tampilan TransactionsView atau kartu error jika pengambilan data gagal.
 */
async function TransactionsContent() {
  await connection();

  const { user, profile } = await getCurrentUserWithProfile();

  if (!user || !profile) {
    redirect("/login");
  }

  // Guard RBAC: Hanya Owner yang berhak mengakses halaman transaksi lengkap
  if (profile.role !== "owner") {
    redirect("/pos");
  }

  const { data: transactions, error } = await getAllTransactions();

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 shadow-md">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="font-bold text-sm text-rose-900">Gagal Memuat Transaksi</p>
            <p className="mt-1 leading-relaxed text-rose-700 font-mono text-xs">{error}</p>
          </div>
        </div>
      )}

      <TransactionsView initialTransactions={transactions || []} />
    </div>
  );
}

/**
 * Kerangka loading sementara saat riwayat seluruh transaksi sedang diambil.
 * @returns {JSX.Element} Placeholder skeleton filter dan tabel transaksi.
 */
function TransactionsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-20 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      <div className="h-12 rounded-xl bg-white/80 border border-[#DEB887]/30" />
      <div className="h-96 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
    </div>
  );
}

/**
 * Halaman rute /transaksi yang membungkus TransactionsContent di dalam Suspense.
 * @returns {JSX.Element} Halaman audit Semua Transaksi Owner.
 */
export default function TransactionsPage() {
  return (
    <Suspense fallback={<TransactionsSkeleton />}>
      <TransactionsContent />
    </Suspense>
  );
}
