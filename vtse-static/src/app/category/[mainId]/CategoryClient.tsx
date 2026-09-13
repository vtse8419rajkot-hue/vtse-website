"use client";
import { useState, useEffect } from "react";

import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI, getProductImageUrl } from "@/lib/api";
import { DynamicIcon, PlaceholderImage } from "@/components/site/helpers";
import { ArrowRight, Loader2, Package } from "lucide-react";

export default function CategoryClient() {
  
  const mainId = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean)[1] || "" : "";
  const [mainCat, setMainCat] = useState<any>(null);
  const [subs, setSubs] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const mainId = typeof window !== "undefined" ? window.location.pathname.split("/").filter(Boolean)[1] || "" : "";
  if (!mainId) return;
    Promise.all([
      fetchAPI<any[]>("/api/categories").catch(() => []),
      fetchAPI<any[]>("/api/products/list").catch(() => []),
    ]).then(([cats, prods]) => {
      setCategories(cats);
      setProducts(prods);
      const mc = cats.find(c => c.id === mainId);
      setMainCat(mc || null);
      const subCats = cats.filter(c => c.parentCategoryId === mainId);
      setSubs(subCats);
      setLoading(false);
    });
  }, [mainId]);

  if (loading) return <main className="min-h-screen bg-[#F5F7FA]"><Navbar /><div className="pt-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div></main>;
  if (!mainCat) return <main className="min-h-screen bg-[#F5F7FA]"><Navbar /><div className="pt-24 text-center"><p>Category not found</p><Link href="/" className="text-teal-600">← Home</Link></div></main>;

  // Count products per sub
  const subProductCount = (subId: string) => {
    return products.filter(p => p.subcategoryId === subId || p.mainCategoryId === mainId).length;
  };

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb */}
        <Link href="/" className="text-sm text-slate-500 hover:text-teal-700">← Home</Link>

        {/* Category header */}
        <div className="mt-4 mb-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-14 h-14 rounded-2xl bg-teal-600 flex items-center justify-center text-white"><DynamicIcon name={mainCat.icon || "CookingPot"} size={28} /></div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{mainCat.name}</h1>
              <p className="text-sm text-slate-500">{mainCat.description}</p>
            </div>
          </div>
        </div>

        {/* Sub-categories as cards */}
        <h2 className="text-lg font-bold text-slate-800 mb-4">Sub-Categories ({subs.length})</h2>
        {subs.length === 0 ? (
          <p className="text-slate-400">No sub-categories yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {subs.map(sub => {
              const count = subProductCount(sub.id);
              return (
                <Link key={sub.id} href={`/category/${mainId}/${sub.id}/`} className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 p-5">
                  <div className="flex items-start gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-${sub.color || "teal"}-100 flex items-center justify-center text-${sub.color || "teal"}-600 shrink-0`}>
                      <DynamicIcon name={sub.icon || "Package"} size={20} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-700">{sub.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{sub.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full font-medium">{count} machines</span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* All products in this main category */}
        <h2 className="text-lg font-bold text-slate-800 mb-4">All Machines ({products.filter(p => p.mainCategoryId === mainId).length})</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.filter(p => p.mainCategoryId === mainId).map(p => {
            const sub = categories.find(c => c.id === p.subcategoryId);
            return (
              <Link key={p.id} href={`/product/${p.name?.toLowerCase().replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").trim().slice(0,80)}`} className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300">
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  {(() => {
                    const pImg = p.imageUrl
                      ? `https://vtse-api.vtse-rjt.workers.dev${p.imageUrl}`
                      : (Array.isArray(p.images) && p.images.length > 0 && p.images[0]
                        ? p.images[0]
                        : (p.id ? `https://vtse-api.vtse-rjt.workers.dev/api/products/${p.id}/image` : null));
                    return pImg ? <img src={pImg} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <PlaceholderImage color={sub?.color || "teal"} model={p.model} name={p.name} icon={sub?.icon} />;
                  })()}
                  {p.badge && <span className="absolute top-3 left-3 bg-amber-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">{p.badge}</span>}
                </div>
                <div className="p-3">
                  <div className="flex items-center gap-1 mb-1"><span className="text-amber-400 text-xs">★</span><span className="text-xs text-teal-700">{p.rating?.toFixed(1)}</span></div>
                  <h3 className="font-bold text-slate-900 text-xs line-clamp-2 group-hover:text-teal-700">{p.name}</h3>
                  <p className="text-[10px] text-slate-400 font-mono">{p.model}</p>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    <div><span className="text-[8px] text-slate-400">Capacity</span><div className="text-[10px] font-semibold">{p.capacity}</div></div>
                    <div><span className="text-[8px] text-slate-400">Power</span><div className="text-[10px] font-semibold">{p.power}</div></div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
