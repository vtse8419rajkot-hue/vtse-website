import Link from "next/link";

import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getAllCategories, getProducts } from "@/lib/data";
import { DynamicIcon, PlaceholderImage } from "@/components/site/helpers";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { getSocialLinks, getFooterContacts } from "@/lib/data";

export async function generateMetadata({ params }: { params: Promise<{ mainId: string }> }) {
  const { mainId } = await params;
  const cat = await db.category.findUnique({ where: { id: mainId } });
  if (!cat) return { title: "Category Not Found" };
  return { title: cat.name, description: cat.description };
}

export default async function CategoryPage({ params }: { params: Promise<{ mainId: string }> }) {
  const { mainId } = await params;
  const mainCat = await db.category.findUnique({ where: { id: mainId } });
  if (!mainCat) notFound();

  const [subs, products, allCats, socials, footerContacts] = await Promise.all([
    db.category.findMany({ where: { parentCategoryId: mainId }, orderBy: { name: "asc" } }),
    getProducts({ mainCategoryId: mainId }),
    getAllCategories(),
    getSocialLinks(),
    getFooterContacts(),
  ]);

  const catMap = new Map(allCats.map((c) => [c.id, c]));

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      {/* Hero header */}
      <section className="relative pt-24 pb-12 bg-teal-gradient overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.15),transparent_60%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
          <div className="text-white">
            <div className="text-xs text-teal-100 mb-2">
              <Link href="/" className="hover:underline">Home</Link> / Categories
            </div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center p-2 shrink-0">
                {mainCat.logoUrl ? (
                   
                  <img src={mainCat.logoUrl} alt={mainCat.name} className="w-full h-full object-contain" />
                ) : (
                  <DynamicIcon name={mainCat.icon} className="w-7 h-7 text-teal-700" />
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold">{mainCat.name}</h1>
            </div>
            <p className="text-teal-100 max-w-2xl">{mainCat.description}</p>
            <p className="text-amber-300 text-sm font-semibold mt-3">{products.length} machines available</p>
          </div>
        </div>
      </section>

      {/* Sub-categories */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Sub-Categories</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subs.map((sub) => {
              const count = products.filter((p) => p.subcategoryId === sub.id).length;
              return (
                <Link
                  key={sub.id}
                  href={`/category/${mainId}/${sub.id}`}
                  className="group p-5 rounded-2xl bg-card border border-border hover:border-teal-500/40 hover:shadow-lg transition-all"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center group-hover:bg-teal-100 transition-colors">
                      <DynamicIcon name={sub.icon} className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800 group-hover:text-teal-700">{sub.name}</h3>
                      <p className="text-xs text-slate-400">{count} machines</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 line-clamp-2">{sub.description}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* All products in this category */}
      <section className="py-12 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">All Machines in {mainCat.name}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {products.map((p) => {
              const sub = catMap.get(p.subcategoryId);
              const imgs = Array.isArray(p.images) ? p.images : [];
              return (
                <Link key={p.id} href={`/product/${p.name.toLowerCase().replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").trim().slice(0,80)}`} className="group bg-card rounded-xl overflow-hidden border border-border hover:shadow-lg transition-all">
                  <div className="aspect-square bg-slate-100">
                    {imgs.length > 0 && imgs[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imgs[0]} alt={p.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <PlaceholderImage color={sub?.color || mainCat.color} model={p.model} name={p.name} icon={sub?.icon} />
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-sm text-slate-800 line-clamp-2 group-hover:text-teal-700">{p.name}</h3>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">{p.model}</p>
                    <p className="text-[11px] text-slate-500 mt-1">{p.capacity} • {p.power}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <Footer socials={socials} contacts={footerContacts} />
    </main>
  );
}
export function generateStaticParams() { return [{ mainId: "__any__" }]; }
