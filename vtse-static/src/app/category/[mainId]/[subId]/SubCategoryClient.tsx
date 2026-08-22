"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI } from "@/lib/api";
import { DynamicIcon, PlaceholderImage } from "@/components/site/helpers";
import { ArrowRight, Loader2 } from "lucide-react";

export default function SubCategoryClient() {
  const pathname = usePathname();
  const parts = pathname?.split("/").filter(Boolean) || [];
  const mainId = parts[1] || "";
  const subId = parts[2] || "";

  const [mainCat, setMainCat] = useState<any>(null);
  const [subCat, setSubCat] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!subId) return;
    Promise.all([
      fetchAPI<any[]>("/api/categories").catch(() => []),
      fetchAPI<any[]>("/api/products").catch(() => []),
    ]).then(([cats, prods]) => {
      setCategories(cats);
      setProducts(prods);
      setMainCat(cats.find(c => c.id === mainId));
      setSubCat(cats.find(c => c.id === subId));
      setLoading(false);
    });
  }, [mainId, subId]);

  if (loading) return <main className="min-h-screen bg-[#F5F7FA]"><Navbar /><div className="pt-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div></main>;
  if (!subCat) return <main className="min-h-screen bg-[#F5F7FA]"><Navbar /><div className="pt-24 text-center"><p>Sub-category not found</p><Link href={`/category/${mainId}/`} className="text-teal-600">← Back</Link></div></main>;

  const subProducts = products.filter(p => p.subcategoryId === subId);
  const siblings = categories.filter(c => c.parentCategoryId === mainId);

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-4">
          <Link href="/" className="hover:text-teal-700">Home</Link><span>/</span>
          <Link href={`/category/${mainId}/`} className="hover:text-teal-700">{mainCat?.name}</Link><span>/</span>
          <span className="text-slate-700">{subCat.name}</span>
        </div>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className={`w-12 h-12 rounded-xl bg-${subCat.color || "teal"}-100 flex items-center justify-center text-${subCat.color || "teal"}-600`}>
            <DynamicIcon name={subCat.icon || "Package"} size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{subCat.name}</h1>
            <p className="text-xs text-slate-500">{subCat.description}</p>
          </div>
        </div>

        {/* Sub-category tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {siblings.map(s => (
            <Link key={s.id} href={`/category/${mainId}/${s.id}/`} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${s.id === subId ? "bg-teal-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}>
              {s.name}
            </Link>
          ))}
        </div>

        {/* Products */}
        <h2 className="text-sm font-bold text-slate-800 mb-3">{subProducts.length} machines</h2>
        {subProducts.length === 0 ? (
          <p className="text-slate-400 text-center py-8">No machines in this category yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subProducts.map(p => (
              <Link key={p.id} href={`/product/${p.name?.toLowerCase().replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").trim().slice(0,80)}`} className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300">
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
                  {Array.isArray(p.images) && p.images[0] ? (
                    <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <PlaceholderImage color={subCat.color || "teal"} model={p.model} name={p.name} icon={subCat.icon} />
                  )}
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
            ))}
          </div>
        )}
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
