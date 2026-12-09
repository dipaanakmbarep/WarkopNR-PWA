/**
 * File ini dibuat untuk: Menyediakan halaman utama Dashboard Owner (/) yang merangkum KPI penjualan hari ini, grafik, dan transaksi terbaru.
 * Hubungan modul: Mengambil profil via getCurrentUserWithProfile, data ringkasan via getDashboardData (src/services/dashboard.js), serta merender komponen dashboard.
 */

import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUserWithProfile } from "@/app/actions/auth";
import { getDashboardData } from "@/services/dashboard";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import SummaryCards from "@/components/dashboard/summary-cards";
import MixedSalesChart from "@/components/dashboard/mixed-sales-chart";
import PaymentComparison from "@/components/dashboard/payment-comparison";
import RecentTransactions from "@/components/dashboard/recent-transactions";
import SystemSyncInfo from "@/components/dashboard/system-sync-info";
import DashboardEmptyState from "@/components/dashboard/dashboard-empty-state";

export const metadata = {
  title: "Dashboard Owner — Warkop NR POS",
  description: "Dashboard operasional kasir dan manajemen Warkop NR",
};

/**
 * Komponen async internal untuk memuat data dashboard secara dinamis dan menerapkan guard RBAC Owner.
 * @returns {Promise<JSX.Element>} Tampilan KPI, grafik penjualan, perbandingan pembayaran, dan 5 transaksi terbaru.
 */
async function DashboardContent() {
  await connection();

  const { user, profile } = await getCurrentUserWithProfile();

  if (!user || !profile) {
    redirect("/login");
  }

  // Jika kasir mengakses root dashboard, arahkan ke Halaman POS
  if (profile.role === "kasir") {
    redirect("/pos");
  }

  // Ambil agregasi metrik penjualan harian dan daftar transaksi terakhir untuk Owner
  const isOwner = profile.role === "owner";
  const { data: dashboardData, error: dashboardError } = await getDashboardData();

  return (
    <div className="space-y-6">
      {/* 1. Page Heading dan Tanggal */}
      <DashboardHeader profile={profile} email={user.email} />

      {/* Error Alert jika query database gagal */}
      {dashboardError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 shadow-md">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="font-bold text-sm text-rose-900">Gagal Mengambil Data Transaksi</p>
            <p className="mt-1 leading-relaxed text-rose-700 font-mono text-[11px]">{dashboardError}</p>
          </div>
        </div>
      )}

      {/* 3. KPI: Total Penjualan, Jumlah Transaksi, Tunai, QRIS */}
      {dashboardData && (
        <SummaryCards data={dashboardData} isOwner={isOwner} />
      )}

      {dashboardData && dashboardData.totalCount > 0 ? (
        <>
          {/* 4. Grafik Penjualan Mixed (Bar + Line) */}
          <MixedSalesChart recentTransactions={dashboardData.recentTransactions} />

          {/* 5. Perbandingan Metode Pembayaran */}
          <PaymentComparison data={dashboardData} />

          {/* 6. Transaksi Terbaru (5 Transaksi Terakhir) */}
          <RecentTransactions transactions={dashboardData.recentTransactions} />
        </>
      ) : (
        <DashboardEmptyState isOwner={isOwner} />
      )}

      {/* 7. Informasi Sinkronisasi dan Status Sistem */}
      <SystemSyncInfo />
    </div>
  );
}

/**
 * Komponen kerangka pemuatan (skeleton) saat data Dashboard sedang diambil dari server.
 * @returns {JSX.Element} Placeholder animasi pulse untuk header, kartu KPI, grafik, dan tabel.
 */
function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="h-20 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      {/* KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
        ))}
      </div>
      {/* Chart Skeleton */}
      <div className="h-64 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      {/* Payment Comparison Skeleton */}
      <div className="h-36 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      {/* Recent Transactions Skeleton */}
      <div className="h-56 rounded-2xl bg-white/80 border border-[#DEB887]/30" />
      {/* System Info Skeleton (tertutup secara default) */}
      <div className="h-11 rounded-xl bg-white/80 border border-[#DEB887]/30" />
    </div>
  );
}

/**
 * Halaman utama rute / yang membungkus DashboardContent dengan Suspense fallback.
 * @returns {JSX.Element} Wrapper Suspense untuk halaman Dashboard Owner.
 */
export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
