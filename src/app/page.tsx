import { getProducts, getMainCategories, getAllCategories, getFaqs, getCertificates, getClients, getApprovedReviews, getBlogs, getSocialLinks, getFooterContacts, getSiteContent, ensureSeeded } from "@/lib/data";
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
import NotificationService from "@/components/site/NotificationService";
import ReviewPopup from "@/components/site/ReviewPopup";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Ensure database is seeded BEFORE any parallel queries (prevents race condition)
  await ensureSeeded();

  const [products, mainCats, allCats, faqs, certificates, clients, reviews, blogs, socials, footerContacts, content] = await Promise.all([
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
    getSiteContent(),
  ]);

  const c = content || ({} as any); // DB content — used by all sections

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
      <Hero content={c} />
      <TrustBadges content={c} />
      <CategoriesSection categories={mainCategoryData} content={c} />
      <ProductsSection products={productCards} content={c} />
      <WhyVTSE content={c} />
      <SpecsShowcase content={c} />
      <CertificatesSection certificates={certificates} content={c} />
      <AboutSection content={c} />
      <ClientsSection clients={clients} content={c} />
      <TestimonialsSection reviews={reviews} content={c} />
      <AICtaSection content={c} />
      <ContactSection content={c} />
      <BlogPreview blogs={blogs} content={c} />
      <FaqSection faqs={faqs} content={c} />
      <Footer socials={socials} contacts={footerContacts} content={c} />

      {/* Floating systems */}
      <CartSystem />
      <AIChat />
      <NotificationService />
      <ReviewPopup />
      <AdminDashboard />
    </main>
  );
}
