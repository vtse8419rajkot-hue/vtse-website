"use client";

import { useState, useEffect } from "react";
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
import type { ProductCardData } from "@/components/site/ProductCard";
import { fetchAPI } from "@/lib/api";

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

export default function Home() {
  const [data, setData] = useState<HomeData>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetchAPI<any[]>("/api/products").catch(() => []),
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
      <Footer socials={data.socials} contacts={data.footerContacts} content={c} />

      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          ⚠️ API connection issue: {error}. Some sections may be empty.
        </div>
      )}
    </main>
  );
}
