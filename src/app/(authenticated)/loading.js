/**
 * File ini dibuat untuk: Menyediakan tampilan kerangka pemuatan (loading skeleton) instan saat berpindah ke rute di bawah grup (authenticated).
 * Hubungan modul: Dirender otomatis oleh Next.js App Router Suspense boundary selama Server Component halaman tujuan masih mengambil data.
 */

/**
 * Komponen skeleton bertema Coklat Klasik untuk memberi umpan balik visual instan (<50ms) saat navigasi pertama kali dibuka.
 * @returns {JSX.Element} Kerangka shimmer halaman rute terautentikasi.
 */
export default function AuthenticatedLoading() {
  return (
    <div className="space-y-6 animate-in fade-in duration-150" aria-busy="true" aria-label="Memuat halaman">
      {/* Header Banner Skeleton */}
      <div className="rounded-2xl p-5 border border-[#DEB887]/40 bg-white/85 shadow-sm flex items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          <div className="h-4 w-36 glass-skeleton" />
          <div className="h-7 w-64 max-w-full glass-skeleton" />
          <div className="h-3.5 w-80 max-w-full glass-skeleton" />
        </div>
        <div className="hidden sm:block h-10 w-32 glass-skeleton shrink-0" />
      </div>

      {/* KPI Summary Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="rounded-2xl p-4 border-t-2 border-t-[#DEB887] border border-[#DEB887]/40 bg-white/85 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 glass-skeleton" />
              <div className="h-8 w-8 rounded-xl glass-skeleton" />
            </div>
            <div className="h-7 w-32 glass-skeleton" />
            <div className="h-3 w-20 glass-skeleton" />
          </div>
        ))}
      </div>

      {/* Main Content Block Skeleton */}
      <div className="rounded-2xl p-5 border border-[#DEB887]/40 bg-white/85 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="h-5 w-48 glass-skeleton" />
          <div className="h-8 w-28 glass-skeleton" />
        </div>
        <div className="h-56 w-full glass-skeleton" />
      </div>
    </div>
  );
}
