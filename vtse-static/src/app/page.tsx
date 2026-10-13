"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, X, ArrowRight } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Hero from "@/components/site/Hero";
import {
  TrustBadges, WhyVTSE, SpecsShowcase, CertificatesSection,
  AboutSection, ClientsSection, TestimonialsSection, AICtaSection, BlogPreview,
} from "@/components/site/ContentSections";
import CategoriesSection, { type MainCategoryData } from "@/components/site/CategoriesSection";
import ProductsSection from "@/components/site/ProductsSection";
import FaqSection from "@/components/site/FaqSection";
import ContactSection from "@/components/site/ContactSection";
import AIChat from "@/components/site/AIChat";
import Footer from "@/components/site/Footer";
import AdSenseAd from "@/components/site/AdSenseAd";
import type { ProductCardData } from "@/components/site/ProductCard";
import { fetchAPI, createSlug } from "@/lib/api";

interface HomeData {
  products: any[];
  categories: any[];
  faqs: any[];
  certificates: any[];
  clients: any[];
  reviews: any[];
  blogs: any[];
  socials: any[];
  footerContacts: any[];
  content: any;
}

const EMPTY: HomeData = {
  products: [], categories: [], faqs: [], certificates: [], clients: [],
  reviews: [], blogs: [], socials: [], footerContacts: [], content: {},
};

const CAT_IMAGES: Record<string, string> = {
  "cat-commercial-kitchen": "/images/cat-commercial.jpg",
  "cat-food-processing": "/images/cat-food-processing.jpg",
};

// Custom category images (fetched from API, falls back to defaults via 302 redirect)
function useCategoryImage(catId: string, fallback: string): string {
  const [img, setImg] = useState<string>(fallback);
  useEffect(() => {
    fetch(`/api/site-image/category-${catId}`, { redirect: "follow" })
      .then((r) => {
        if (r.ok && (r.headers.get("content-type") || "").includes("image")) {
          setImg(r.url);
        }
      })
      .catch(() => setImg(fallback));
  }, [catId, fallback]);
  return img;
}

export default function Home() {
  const [data, setData] = useState<HomeData>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  // Floating search button + overlay state (Feature 2)
  const [showSearch, setShowSearch] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const handleScroll = () => {
      setShowSearch(window.scrollY > 600);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchAPI<any[]>("/api/products/list").catch(() => []),
      fetchAPI<any[]>("/api/categories").catch(() => []),
      fetchAPI<any[]>("/api/faqs").catch(() => []),
      fetchAPI<any[]>("/api/certificates").catch(() => []),
      fetchAPI<any[]>("/api/clients").catch(() => []),
      fetchAPI<any[]>("/api/reviews").catch(() => []),
      fetchAPI<any[]>("/api/blogs?take=2").catch(() => []),
      fetchAPI<any[]>("/api/social-links").catch(() => []),
      fetchAPI<any[]>("/api/footer-contacts").catch(() => []),
      fetchAPI<any>("/api/content").catch(() => ({})),
    ])
      .then(([products, categories, faqs, certificates, clients, reviews, blogs, socials, footerContacts, content]) => {
        if (!mounted) return;
        setData({ products, categories, faqs, certificates, clients, reviews, blogs, socials, footerContacts, content });
      })
      .catch((e) => {
        if (!mounted) return;
        setError(e?.message || "Failed to load");
      });
    return () => { mounted = false; };
  }, []);

  const c = data.content || {};

  // Build catMap for product → subcategory color/icon/name lookup
  const catMap = new Map(data.categories.map((cat) => [cat.id, cat]));

  // Map products → ProductCardData
  const productCards: ProductCardData[] = data.products.map((p) => {
    const sub = catMap.get(p.subcategoryId);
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

  // Build main category data with subcategories + product counts + images
  const mainCats = data.categories.filter((cat) => !cat.parentCategoryId || cat.parentCategoryId === "" || cat.parentCategoryId === null);
  const mainCategoryData: MainCategoryData[] = mainCats.map((mc) => {
    const subs = data.categories.filter((c) => c.parentCategoryId === mc.id);
    const productCount = data.products.filter((p) => p.mainCategoryId === mc.id).length;
    return {
      id: mc.id,
      name: mc.name,
      description: mc.description,
      icon: mc.icon,
      color: mc.color,
      image: CAT_IMAGES[mc.id] || mc.logoUrl || "",
      subcategories: subs.map((s) => ({ id: s.id, name: s.name })),
      productCount,
    };
  });

  return (
    <main className="min-h-screen flex flex-col" style={{ background: "var(--background)" }}>
      <Navbar />
      <Hero content={c} />
      <TrustBadges content={c} />
      <CategoriesSection categories={mainCategoryData} content={c} />
      <ProductsSection products={productCards} content={c} />
      <WhyVTSE content={c} />
      <SpecsShowcase content={c} />
      <CertificatesSection certificates={data.certificates} content={c} />
      <AboutSection content={c} />
      <ClientsSection clients={data.clients} content={c} />
      <TestimonialsSection reviews={data.reviews} content={c} />
      <AICtaSection content={c} />
      <ContactSection content={c} />
      <BlogPreview blogs={data.blogs} content={c} />
      <FaqSection faqs={data.faqs} content={c} />
      <AIChat />
      {/* Google AdSense — auto ad placement */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <AdSenseAd />
      </div>
      <Footer socials={data.socials} contacts={data.footerContacts} content={c} />

      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          ⚠️ API connection issue: {error}. Some sections may be empty.
        </div>
      )}

      {/* Floating Search Button (Feature 2) */}
      {showSearch && !searchOpen && (
        <button
          onClick={() => setSearchOpen(true)}
          className="fixed bottom-6 left-6 z-40 w-14 h-14 rounded-full bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center"
          aria-label="Search products"
        >
          <Search size={24} />
        </button>
      )}

      {/* Search Overlay (Feature 2) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center gap-3">
              <Search className="w-5 h-5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, blogs, machines..."
                className="flex-1 text-sm outline-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="text-slate-400 hover:text-slate-600"
                aria-label="Close search"
              >
                <X size={20} />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {searchQuery &&
                (() => {
                  const q = searchQuery.toLowerCase().trim();
                  if (!q) return null;

                  // Search products: name, model, shortDesc, capacity, power
                  const productResults = data.products
                    .filter(
                      (p) =>
                        (p.name || "").toLowerCase().includes(q) ||
                        (p.model || "").toLowerCase().includes(q) ||
                        (p.shortDesc || "").toLowerCase().includes(q) ||
                        (p.capacity || "").toLowerCase().includes(q) ||
                        (p.power || "").toLowerCase().includes(q),
                    )
                    .slice(0, 8);

                  // Search blogs: title, subtitle, machineName
                  const blogResults = (data.blogs || [])
                    .filter(
                      (b: any) =>
                        (b.title || "").toLowerCase().includes(q) ||
                        (b.subtitle || "").toLowerCase().includes(q) ||
                        (b.machineName || "").toLowerCase().includes(q),
                    )
                    .slice(0, 5);

                  const total = productResults.length + blogResults.length;

                  if (total === 0) {
                    return (
                      <p className="text-center py-8 text-slate-400 text-sm">
                        No results for &quot;{searchQuery}&quot;. Try different keywords like &quot;fryer&quot;, &quot;mixer&quot;, &quot;grinder&quot;.
                      </p>
                    );
                  }

                  return (
                    <>
                      {productResults.length > 0 && (
                        <div className="px-3 py-1.5 bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Products ({productResults.length})
                        </div>
                      )}
                      {productResults.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${createSlug(p.name)}/`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-3 hover:bg-slate-50 border-b border-slate-50"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">{p.name}</p>
                            <p className="text-xs text-slate-400 font-mono">{p.model}</p>
                          </div>
                          <ArrowRight size={16} className="text-teal-600" />
                        </Link>
                      ))}
                      {blogResults.length > 0 && (
                        <div className="px-3 py-1.5 bg-amber-50 text-xs font-semibold text-amber-600 uppercase tracking-wide">
                          Blog Posts ({blogResults.length})
                        </div>
                      )}
                      {blogResults.map((b: any) => (
                        <Link
                          key={b.id}
                          href={`/blog/${b.id}/`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-3 hover:bg-amber-50 border-b border-slate-50"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">{b.title}</p>
                            <p className="text-xs text-slate-400">{b.subtitle || b.machineName}</p>
                          </div>
                          <ArrowRight size={16} className="text-amber-600" />
                        </Link>
                      ))}
                    </>
                  );
                })()}
              {!searchQuery && (
                <p className="text-center py-8 text-slate-400 text-sm">Search products, blogs, machines... e.g. &quot;fryer&quot;, &quot;mixer&quot;, &quot;grinder&quot;</p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
