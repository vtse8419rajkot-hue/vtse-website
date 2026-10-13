"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI } from "@/lib/api";
import {
  DynamicIcon,
  PlaceholderImage,
  getBadgeClass,
  getProductImageUrl,
} from "@/components/site/helpers";
import { createSlug } from "@/lib/api";
import { ArrowRight, Loader2 } from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://vtse-api.vtse-rjt.workers.dev";

export default function SubSubCategoryClient() {
  // Extract mainId, subId, subSubId from window.location.pathname
  const parts =
    typeof window !== "undefined"
      ? window.location.pathname.split("/").filter(Boolean)
      : [];
  // parts[0] = "category", parts[1] = mainId, parts[2] = subId, parts[3] = subSubId
  const mainId = parts[1] || "";
  const subId = parts[2] || "";
  const subSubId = parts[3] || "";

  const [mainCat, setMainCat] = useState<any>(null);
  const [subCat, setSubCat] = useState<any>(null);
  const [subSubCat, setSubSubCat] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!subSubId) return;
    let cancelled = false;
    Promise.all([
      fetchAPI<any[]>("/api/categories").catch(() => []),
      // Try the /list endpoint first (matches admin's additionalCategories
      // shape); fall back to /api/products if it 404s.
      fetchAPI<any[]>("/api/products/list")
        .catch(() => fetchAPI<any[]>("/api/products/list").catch(() => [])),
    ]).then(([cats, prods]) => {
      if (cancelled) return;
      setCategories(cats || []);
      setProducts(prods || []);
      setMainCat(cats?.find((c: any) => c.id === mainId) || null);
      setSubCat(cats?.find((c: any) => c.id === subId) || null);
      setSubSubCat(cats?.find((c: any) => c.id === subSubId) || null);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mainId, subId, subSubId]);

  if (loading)
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Navbar />
        <div className="pt-24 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
        </div>
      </main>
    );

  if (!subSubCat)
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Navbar />
        <div className="pt-24 text-center">
          <p>Sub-sub-category not found</p>
          <Link
            href={`/category/${mainId}/${subId}/`}
            className="text-teal-600"
          >
            ← Back
          </Link>
        </div>
      </main>
    );

  // Products belonging to this sub-sub-category (direct or via additionalCategories)
  const subSubProducts = products.filter(
    (p) =>
      p.subSubCategoryId === subSubId ||
      (Array.isArray(p.additionalCategories) &&
        p.additionalCategories.includes(subSubId)),
  );

  // Sibling sub-sub categories (under the same subId)
  const siblings = categories.filter(
    (c) => c.parentCategoryId === subId,
  );

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-4 flex-wrap">
          <Link href="/" className="hover:text-teal-700">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/category/${mainId}/`}
            className="hover:text-teal-700"
          >
            {mainCat?.name}
          </Link>
          <span>/</span>
          <Link
            href={`/category/${mainId}/${subId}/`}
            className="hover:text-teal-700"
          >
            {subCat?.name}
          </Link>
          <span>/</span>
          <span className="text-slate-700">{subSubCat.name}</span>
        </div>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div
            className={`w-12 h-12 rounded-xl bg-${subSubCat.color || "teal"}-100 flex items-center justify-center text-${subSubCat.color || "teal"}-600`}
          >
            <DynamicIcon name={subSubCat.icon || "Package"} size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {subSubCat.name}
            </h1>
            <p className="text-xs text-slate-500">
              {subSubCat.description}
            </p>
          </div>
        </div>

        {/* Sibling sub-sub category tabs */}
        {siblings.length > 1 && (
          <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            {siblings.map((s) => (
              <Link
                key={s.id}
                href={`/category/${mainId}/${subId}/${s.id}/`}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  s.id === subSubId
                    ? "bg-amber-500 text-white"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                {s.name}
              </Link>
            ))}
          </div>
        )}

        {/* Products */}
        <h2 className="text-sm font-bold text-slate-800 mb-3">
          {subSubProducts.length} machines
        </h2>
        {subSubProducts.length === 0 ? (
          <p className="text-slate-400 text-center py-8">
            No machines in this sub-sub-category yet.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subSubProducts.map((p) => {
              const slug = p.id; // use product ID — worker resolves it + redirects to custom slug if set
              // Build image URL directly — prefer imageUrl field, fall back to /api/products/:id/image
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
                        color={subSubCat.color || "teal"}
                        model={p.model}
                        name={p.name}
                        icon={subSubCat.icon}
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
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
