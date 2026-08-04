import { getProducts, getAllCategories, getSocialLinks, getFooterContacts, getSiteContent } from "@/lib/data";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import ProductsSection from "@/components/site/ProductsSection";
import type { ProductCardData } from "@/components/site/ProductCard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "All Machines — Commercial Kitchen & Food Processing Equipment",
  description: "Browse all 55+ commercial kitchen and food processing machines from VTSE. SS 304 construction, 1-year warranty, free installation.",
};

export default async function MachinesPage() {
  const [products, allCats, socials, footerContacts, content] = await Promise.all([
    getProducts(),
    getAllCategories(),
    getSocialLinks(),
    getFooterContacts(),
    getSiteContent(),
  ]);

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

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <section className="pt-24 pb-8 bg-teal-gradient">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center text-white">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">All Machines</h1>
          <p className="text-teal-100">Browse our complete range of {products.length} commercial kitchen & food processing machines</p>
        </div>
      </section>
      <ProductsSection products={productCards} content={content} mode="full" />
      <Footer socials={socials} contacts={footerContacts} content={content} />
    </main>
  );
}
