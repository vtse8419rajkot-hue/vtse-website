"use client";

import { useState, useMemo, useRef } from "react";
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, LayoutGrid, Package } from "lucide-react";
import ProductCard, { type ProductCardData } from "./ProductCard";

type Mode = "preview" | "full";

const PAGE_SIZE_OPTIONS = [8, 16, 32, 48];

function getPageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  if (current > 3) pages.push("…");
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
    pages.push(i);
  }
  if (current < total - 2) pages.push("…");
  pages.push(total);
  return pages;
}

export default function ProductsSection({
  products,
  content = {} as any,
  mode = "preview",
}: {
  products: ProductCardData[];
  content?: any;
  mode?: Mode;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [pageSize, setPageSize] = useState<number>(16);
  const [page, setPage] = useState<number>(1);
  const gridTopRef = useRef<HTMLDivElement>(null);

  const isFull = mode === "full";

  const subcategories = useMemo(() => {
    const set = new Map<string, string>();
    products.forEach((p) => {
      if (p.subcategoryName) set.set(p.subcategoryName, p.subcategoryName);
    });
    return Array.from(set.values());
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesQuery =
        !query ||
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.model.toLowerCase().includes(query.toLowerCase()) ||
        p.shortDesc.toLowerCase().includes(query.toLowerCase());
      const matchesFilter = filter === "all" || p.subcategoryName === filter;
      return matchesQuery && matchesFilter;
    });
  }, [products, query, filter]);

  // Reset to page 1 when filter / search / page size changes (handled in handlers below)
  const total = filtered.length;
  const totalPages = isFull ? Math.max(1, Math.ceil(total / pageSize)) : 1;
  const safePage = Math.min(page, totalPages);
  const previewLimit = 24;
  const startIdx = isFull ? (safePage - 1) * pageSize : 0;
  const endIdx = isFull ? startIdx + pageSize : previewLimit;
  const visible = isFull ? filtered.slice(startIdx, endIdx) : filtered.slice(0, previewLimit);

  const goToPage = (p: number) => {
    const target = Math.max(1, Math.min(p, totalPages));
    setPage(target);
    if (gridTopRef.current) {
      gridTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const pageSizeSelector = (
    <div className="rounded-xl border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
        <LayoutGrid className="w-4 h-4 text-teal-600" /> Machines per page
      </h3>
      <div className="grid grid-cols-4 lg:grid-cols-2 gap-2">
        {PAGE_SIZE_OPTIONS.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => { setPageSize(n); setPage(1); }}
            aria-pressed={pageSize === n}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
              pageSize === n
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-background border border-border text-slate-600 hover:border-teal-400 hover:text-teal-700"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  const totalCountCard = (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
        <Package className="w-3.5 h-3.5" /> Total machines
      </p>
      <p className="text-2xl font-bold text-teal-700">{total}</p>
      <p className="text-xs text-slate-400 mt-1">
        {isFull ? `across ${totalPages} page${totalPages > 1 ? "s" : ""}` : "showing top 24"}
      </p>
    </div>
  );

  return (
    <section id="products" className="py-16 sm:py-24 bg-background scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            Our Products
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.productsTitle || "55+ Commercial Kitchen & Food Processing Machines"}
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            {content.productsSubtitle || "Browse our complete range of SS 304 equipment. All machines come with warranty, free installation, and lifetime service support."}
          </p>
        </div>

        {isFull ? (
          <div className="grid lg:grid-cols-[240px_1fr] gap-6">
            {/* Sidebar */}
            <aside className="lg:sticky lg:top-24 lg:self-start space-y-4 order-2 lg:order-1">
              {pageSizeSelector}
              {totalCountCard}
              <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-2">Tips</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Use the search bar to find machines by name or model. Filter by category to narrow
                  results. Pick how many machines you want to view per page.
                </p>
              </div>
            </aside>

            {/* Main column */}
            <div className="order-1 lg:order-2" ref={gridTopRef}>
              {/* Search + filter */}
              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                    placeholder="Search machines by name or model..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                  />
                </div>
                <div className="relative">
                  <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <select
                    value={filter}
                    onChange={(e) => { setFilter(e.target.value); setPage(1); }}
                    className="appearance-none pl-10 pr-8 py-3 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 min-w-[200px]"
                  >
                    <option value="all">All Categories</option>
                    {subcategories.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Count + mobile page size hint */}
              <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
                <p className="text-sm text-slate-500">
                  Showing{" "}
                  <span className="font-semibold text-teal-700">
                    {total === 0 ? 0 : startIdx + 1}–{Math.min(endIdx, total)}
                  </span>{" "}
                  of <span className="font-semibold text-teal-700">{total}</span> machines
                </p>
                <p className="text-xs text-slate-400 lg:hidden">
                  Per page: <span className="font-semibold text-teal-700">{pageSize}</span>
                </p>
              </div>

              {/* Grid */}
              {visible.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <Search className="w-12 h-12 mx-auto mb-3 opacity-40" />
                  <p>No machines found. Try a different search.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {visible.map((p, i) => (
                    <ProductCard key={p.id} p={p} index={i} />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {isFull && totalPages > 1 && (
                <nav
                  className="mt-10 flex items-center justify-center gap-1.5 flex-wrap"
                  aria-label="Pagination"
                >
                  <button
                    type="button"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage <= 1}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium border border-border bg-card text-slate-600 hover:border-teal-400 hover:text-teal-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-slate-600 transition"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </button>

                  {getPageNumbers(safePage, totalPages).map((p, i) =>
                    p === "…" ? (
                      <span
                        key={`ellipsis-${i}`}
                        className="px-3 py-2 text-slate-400 select-none"
                        aria-hidden
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        aria-current={safePage === p ? "page" : undefined}
                        className={`min-w-[40px] px-3 py-2 rounded-lg text-sm font-semibold border transition ${
                          safePage === p
                            ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                            : "bg-card border-border text-slate-600 hover:border-teal-400 hover:text-teal-700"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium border border-border bg-card text-slate-600 hover:border-teal-400 hover:text-teal-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-border disabled:hover:text-slate-600 transition"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}

              <p className="text-center text-xs text-slate-400 mt-4">
                Page <span className="font-semibold text-slate-600">{safePage}</span> of{" "}
                <span className="font-semibold text-slate-600">{totalPages}</span>
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Search + filter */}
            <div className="flex flex-col sm:flex-row gap-3 mb-8 max-w-3xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  placeholder="Search machines by name or model..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                />
              </div>
              <div className="relative">
                <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <select
                  value={filter}
                  onChange={(e) => { setFilter(e.target.value); setPage(1); }}
                  className="appearance-none pl-10 pr-8 py-3 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 min-w-[200px]"
                >
                  <option value="all">All Categories</option>
                  {subcategories.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Count */}
            <p className="text-sm text-slate-500 mb-6 text-center">
              Showing <span className="font-semibold text-teal-700">{filtered.length}</span> of{" "}
              {products.length} machines
            </p>

            {/* Grid */}
            {filtered.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <Search className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p>No machines found. Try a different search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {visible.map((p, i) => (
                  <ProductCard key={p.id} p={p} index={i} />
                ))}
              </div>
            )}

            {products.length > previewLimit && (
              <div className="text-center mt-10">
                <a
                  href="/machines"
                  className="inline-flex items-center gap-2 text-teal-700 font-semibold hover:underline"
                >
                  View all {products.length} machines →
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
