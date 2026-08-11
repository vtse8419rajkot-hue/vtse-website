/**
 * Loading skeleton for category pages.
 * Shows instantly while the actual page data loads.
 */
export default function CategoryLoading() {
  return (
    <main className="min-h-screen flex flex-col bg-background">
      {/* Hero skeleton */}
      <section className="pt-24 pb-12 bg-teal-gradient">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-4 w-32 bg-white/30 rounded animate-pulse mb-3" />
          <div className="flex items-center gap-3 mb-3">
            <div className="w-14 h-14 bg-white/30 rounded-2xl animate-pulse" />
            <div className="h-8 w-64 bg-white/30 rounded animate-pulse" />
          </div>
          <div className="h-4 w-96 bg-white/30 rounded animate-pulse" />
        </div>
      </section>

      {/* Products grid skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="aspect-square bg-slate-200 animate-pulse" />
              <div className="p-3 space-y-2">
                <div className="h-4 w-3/4 bg-slate-200 rounded animate-pulse" />
                <div className="h-3 w-1/2 bg-slate-200 rounded animate-pulse" />
                <div className="h-3 w-2/3 bg-slate-200 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
