"use client";
import { useState, useEffect } from "react";

import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI, createSlug } from "@/lib/api";
import {
  DynamicIcon,
  PlaceholderImage,
  getBadgeClass,
  getProductImageUrl,
} from "@/components/site/helpers";
import { Loader2 } from "lucide-react";
import RefrigerationCategorySEO from "@/components/site/RefrigerationCategorySEO";

const REFRIGERATION_SUB_ID = "sub-fp-5";

export default function SubCategoryClient() {
  const parts =
    typeof window !== "undefined"
      ? window.location.pathname.split("/").filter(Boolean)
      : [];
  const mainId = parts[1] || "";
  const subId = parts[2] || "";

  const [mainCat, setMainCat] = useState<any>(null);
  const [subCat, setSubCat] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [subSubs, setSubSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!subId) return;
    let cancelled = false;
    Promise.all([
      fetchAPI<any[]>("/api/categories").catch(() => []),
      // Use /api/products/list (per spec) with fallback to /api/products.
      fetchAPI<any[]>("/api/products/list")
        .catch(() => fetchAPI<any[]>("/api/products/list").catch(() => [])),
    ]).then(([cats, prods]) => {
      if (cancelled) return;
      setCategories(cats || []);
      setProducts(prods || []);
      const mc = cats?.find((c: any) => c.id === mainId) || null;
      const sc = cats?.find((c: any) => c.id === subId) || null;
      setMainCat(mc);
      setSubCat(sc);
      // Sub-sub categories whose parent is this sub
      setSubSubs((cats || []).filter((c: any) => c.parentCategoryId === subId));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mainId, subId]);

  if (loading)
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Navbar />
        <div className="pt-24 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
        </div>
      </main>
    );

  if (!subCat)
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Navbar />
        <div className="pt-24 text-center">
          <p>Sub-category not found</p>
          <Link href={`/category/${mainId}/`} className="text-teal-600">
            ← Back
          </Link>
        </div>
      </main>
    );

  // Products in this sub — include additionalCategories too.
  const subProducts = products.filter(
    (p) =>
      p.subcategoryId === subId ||
      (Array.isArray(p.additionalCategories) &&
        p.additionalCategories.includes(subId)),
  );

  const siblings = categories.filter((c) => c.parentCategoryId === mainId);

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-4">
          <Link href="/" className="hover:text-teal-700">
            Home
          </Link>
          <span>/</span>
          <Link href={`/category/${mainId}/`} className="hover:text-teal-700">
            {mainCat?.name}
          </Link>
          <span>/</span>
          <span className="text-slate-700">{subCat.name}</span>
        </div>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div
            className={`w-12 h-12 rounded-xl bg-${subCat.color || "teal"}-100 flex items-center justify-center text-${subCat.color || "teal"}-600`}
          >
            <DynamicIcon name={subCat.icon || "Package"} size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{subCat.name}</h1>
            <p className="text-xs text-slate-500">{subCat.description}</p>
          </div>
        </div>

        {/* Sibling sub-category tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {siblings.map((s) => (
            <Link
              key={s.id}
              href={`/category/${mainId}/${s.id}/`}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                s.id === subId
                  ? "bg-teal-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              {s.name}
            </Link>
          ))}
        </div>

        {/* Sub-sub category cards (3rd level) */}
        {subSubs.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              Sub-Sub Categories ({subSubs.length})
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subSubs.map((ssc) => {
                // Count products in this sub-sub (including additionalCategories)
                const cnt = products.filter(
                  (p) =>
                    p.subSubCategoryId === ssc.id ||
                    (Array.isArray(p.additionalCategories) &&
                      p.additionalCategories.includes(ssc.id)),
                ).length;
                return (
                  <Link
                    key={ssc.id}
                    href={`/category/${mainId}/${subId}/${ssc.id}/`}
                    className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 p-5"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-12 h-12 rounded-xl bg-${ssc.color || "amber"}-100 flex items-center justify-center text-${ssc.color || "amber"}-600 shrink-0`}
                      >
                        <DynamicIcon name={ssc.icon || "Package"} size={20} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-700">
                          {ssc.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {ssc.description}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                            {cnt} machines
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Products */}
        <h2 className="text-sm font-bold text-slate-800 mb-3">
          {subProducts.length} machines
        </h2>
        {subProducts.length === 0 ? (
          <p className="text-slate-400 text-center py-8">
            No machines in this category yet.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subProducts.map((p) => {
              const slug = p.id; // use product ID — worker resolves it + redirects to custom slug if set
              // Build image URL — try imageUrl field first, then images[0], then construct from ID
              const img = p.imageUrl
                ? `https://vtse-api.vtse-rjt.workers.dev${p.imageUrl}`
                : (Array.isArray(p.images) && p.images.length > 0 && p.images[0]
                  ? p.images[0]
                  : (p.id ? `https://vtse-api.vtse-rjt.workers.dev/api/products/${p.id}/image` : null));
              const badgeCls = getBadgeClass(p.badge);
              return (
                <Link
                  key={p.id}
                  href={`/product/${slug}`}
                  className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
                    {img ? (
                      <img
                        src={img}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <PlaceholderImage
                        color={subCat.color || "teal"}
                        model={p.model}
                        name={p.name}
                        icon={subCat.icon}
                      />
                    )}
                    {badgeCls && (
                      <span
                        className={`absolute top-3 left-3 px-2 py-1 rounded-full text-[10px] font-bold ${badgeCls}`}
                      >
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-amber-400 text-xs">★</span>
                      <span className="text-xs text-teal-700">
                        {Number(p.rating || 4.5).toFixed(1)}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-xs line-clamp-2 group-hover:text-teal-700">
                      {p.name}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {p.model}
                    </p>
                    <div className="grid grid-cols-2 gap-1 mt-1">
                      <div>
                        <span className="text-[8px] text-slate-400">
                          Capacity
                        </span>
                        <div className="text-[10px] font-semibold">
                          {p.capacity}
                        </div>
                      </div>
                      <div>
                        <span className="text-[8px] text-slate-400">Power</span>
                        <div className="text-[10px] font-semibold">
                          {p.power}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
      {/* ─── Refrigeration category SEO section ─── */}
      {subId === REFRIGERATION_SUB_ID && (
        <RefrigerationCategorySEO
          products={subProducts.map((p) => ({
            id: p.id,
            name: p.name,
            model: p.model,
            capacity: p.capacity,
            power: p.power,
            shortDesc: p.shortDesc,
          }))}
          mainCatName={mainCat?.name}
        />
      )}

      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
