"use client";

import { useState, useMemo } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import ProductCard, { type ProductCardData } from "./ProductCard";

export default function ProductsSection({ products, content = {} as any }: { products: ProductCardData[]; content?: any }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");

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

        {/* Search + filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8 max-w-3xl mx-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search machines by name or model..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
            />
          </div>
          <div className="relative">
            <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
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
            {filtered.slice(0, 24).map((p, i) => (
              <ProductCard key={p.id} p={p} index={i} />
            ))}
          </div>
        )}

        {products.length > 24 && (
          <div className="text-center mt-10">
            <a
              href="/machines"
              className="inline-flex items-center gap-2 text-teal-700 font-semibold hover:underline"
            >
              View all {products.length} machines →
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
