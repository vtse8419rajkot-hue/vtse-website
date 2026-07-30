import { getProducts, getMainCategories, getAllCategories, getFaqs, getCertificates, getClients, getApprovedReviews, getBlogs, getSocialLinks, getFooterContacts, ensureSeeded } from "@/lib/data";
import Navbar from "@/components/site/Navbar";
import Hero from "@/components/site/Hero";
import { TrustBadges, WhyVTSE, SpecsShowcase, CertificatesSection, AboutSection, ClientsSection, TestimonialsSection, AICtaSection, BlogPreview } from "@/components/site/ContentSections";
import CategoriesSection, { type MainCategoryData } from "@/components/site/CategoriesSection";
import ProductsSection from "@/components/site/ProductsSection";
import type { ProductCardData } from "@/components/site/ProductCard";
import FaqSection from "@/components/site/FaqSection";
import ContactSection from "@/components/site/ContactSection";
import Footer from "@/components/site/Footer";
import CartSystem from "@/components/site/CartSystem";
import AIChat from "@/components/site/AIChat";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Ensure database is seeded BEFORE any parallel queries (prevents race condition)
  await ensureSeeded();

  const [products, mainCats, allCats, faqs, certificates, clients, reviews, blogs, socials, footerContacts] = await Promise.all([
    getProducts(),
    getMainCategories(),
    getAllCategories(),
    getFaqs(),
    getCertificates(),
    getClients(),
    getApprovedReviews(),
    getBlogs({ take: 2 }),
    getSocialLinks(),
    getFooterContacts(),
  ]);

  // Map category color + icon to products
  const catMap = new Map(allCats.map((c) => [c.id, c]));
  const productCards: ProductCardData[] = products.map((p) => {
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
      subcategoryName: sub?.name,
    };
  });

  // Build main category data with subcategories + product counts + images
  const catImages: Record<string, string> = {
    "cat-commercial-kitchen": "/images/cat-commercial.jpg",
    "cat-food-processing": "/images/cat-food-processing.jpg",
  };
  const mainCategoryData: MainCategoryData[] = mainCats.map((mc) => {
    const subs = allCats.filter((c) => c.parentCategoryId === mc.id);
    const productCount = products.filter((p) => p.mainCategoryId === mc.id).length;
    return {
      id: mc.id,
      name: mc.name,
      description: mc.description,
      icon: mc.icon,
      color: mc.color,
      image: catImages[mc.id] || mc.logoUrl || "",
      subcategories: subs.map((s) => ({ id: s.id, name: s.name })),
      productCount,
    };
  });

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <Hero />
      <TrustBadges />
      <CategoriesSection categories={mainCategoryData} />
      <ProductsSection products={productCards} />
      <WhyVTSE />
      <SpecsShowcase />
      <CertificatesSection certificates={certificates} />
      <AboutSection />
      <ClientsSection clients={clients} />
      <TestimonialsSection reviews={reviews} />
      <AICtaSection />
      <ContactSection />
      <BlogPreview blogs={blogs} />
      <FaqSection faqs={faqs} />
      <Footer socials={socials} contacts={footerContacts} />

      {/* Floating systems */}
      <CartSystem />
      <AIChat />
      <AdminDashboard />
    </main>
  );
}
