/**
 * Loading skeleton for product detail page.
 * Shows instantly while the actual page data loads.
 */
export default function ProductLoading() {
  return (
    <main className="min-h-screen flex flex-col bg-background pt-20">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        {/* Breadcrumb skeleton */}
        <div className="h-4 w-48 bg-slate-200 rounded animate-pulse mb-6" />

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Image skeleton */}
          <div className="aspect-square bg-slate-200 rounded-2xl animate-pulse" />

          {/* Details skeleton */}
          <div className="space-y-4">
            <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
            <div className="h-8 w-3/4 bg-slate-200 rounded animate-pulse" />
            <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
            <div className="h-20 w-full bg-slate-200 rounded animate-pulse" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-16 bg-slate-200 rounded-lg animate-pulse" />
              <div className="h-16 bg-slate-200 rounded-lg animate-pulse" />
              <div className="h-16 bg-slate-200 rounded-lg animate-pulse" />
            </div>
            <div className="h-12 w-full bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-12 w-full bg-slate-200 rounded-lg animate-pulse" />
          </div>
        </div>
      </div>
    </main>
  );
}
