"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import ProductsSection from "@/components/site/ProductsSection";
import type { ProductCardData } from "@/components/site/ProductCard";
import { fetchAPI } from "@/lib/api";
import { Loader2 } from "lucide-react";

function MachinesContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams?.get("category") || "";

  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [content, setContent] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      fetchAPI<any[]>("/api/products/list").catch(() => []),
      fetchAPI<any[]>("/api/categories").catch(() => []),
      fetchAPI<any>("/api/content").catch(() => ({})),
    ])
      .then(([prods, cats, c]) => {
        if (!mounted) return;
        const catMap = new Map<string, any>(cats.map((cat: any) => [cat.id as string, cat] as const));
        const cards: ProductCardData[] = prods.map((p: any) => {
          const sub = catMap.get(p.subcategoryId) as any;
          return {
            id: p.id,
            name: p.name,
            model: p.model,
            shortDesc: p.shortDesc,
            capacity: p.capacity,
            power: p.power,
            rating: p.rating,
            stockStatus: p.stockStatus,
            badge: p.badge,
            color: sub?.color || "teal",
            icon: sub?.icon || "CookingPot",
            images: Array.isArray(p.images) ? p.images : [],
      imageUrl: p.imageUrl || "",
            seoHashtags: Array.isArray(p.seoHashtags) ? p.seoHashtags : [],
            subcategoryName: sub?.name,
          };
        });
        setProducts(cards);
        setContent(c);
      })
      .catch((e) => setError(e?.message || "Failed to load"))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  // If user came with ?category=, we still pass all products to ProductsSection.
  // The user can use the filter dropdown inside it to narrow by subcategory.

  return (
    <main className="min-h-screen flex flex-col pt-20" style={{ background: "var(--background)" }}>
      <Navbar />

      {/* Hero header */}
      <section className="bg-teal-gradient text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-semibold uppercase tracking-wide mb-3">
            All Machines
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3">
            {content.productsTitle || "Our Complete Range of Machines"}
          </h1>
          <p className="text-teal-100/80 max-w-2xl mx-auto text-sm sm:text-base">
            {content.productsSubtitle || "Browse our complete catalogue of SS 304 commercial kitchen and food processing machines."}
          </p>
          {initialCategory && (
            <p className="text-amber-200 text-xs mt-3">
              Filter pre-selected for: <strong>{initialCategory}</strong> (use dropdown below to change)
            </p>
          )}
        </div>
      </section>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-32">
          <div className="text-center">
            <Loader2 className="w-12 h-12 text-teal-600 animate-spin mx-auto mb-4" />
            <p className="text-slate-500 text-sm">Loading machines…</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center py-32">
          <div className="text-center">
            <p className="text-slate-700 mb-4">⚠️ {error}</p>
            <Link href="/" className="text-teal-700 font-semibold hover:underline">← Back to home</Link>
          </div>
        </div>
      ) : (
        <ProductsSection products={products} content={content} mode="full" />
      )}

      <Footer socials={[]} contacts={[]} />
    </main>
  );
}

export default function MachinesPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center" style={{ background: "var(--background)" }}>
          <Loader2 className="w-12 h-12 text-teal-600 animate-spin" />
        </main>
      }
    >
      <MachinesContent />
    </Suspense>
  );
}
