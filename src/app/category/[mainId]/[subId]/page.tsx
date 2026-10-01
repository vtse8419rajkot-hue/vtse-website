import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getAllCategories, getProducts, ensureSeeded } from "@/lib/data";
import { PlaceholderImage } from "@/components/site/helpers";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { getSocialLinks, getFooterContacts } from "@/lib/data";


export async function generateMetadata({ params }: { params: Promise<{ mainId: string; subId: string }> }) {
  const { mainId, subId } = await params;
  await ensureSeeded();
  const sub = await db.category.findUnique({ where: { id: subId } });
  if (!sub) return { title: "Sub-Category Not Found" };
  return { title: `${sub.name} | VTSE`, description: sub.description };
}

export default async function SubCategoryPage({ params }: { params: Promise<{ mainId: string; subId: string }> }) {
  const { mainId, subId } = await params;
  await ensureSeeded();

  const mainCat = await db.category.findUnique({ where: { id: mainId } });
  if (!mainCat) notFound();
  const subCat = await db.category.findUnique({ where: { id: subId } });
  if (!subCat) notFound();

  // Get all category IDs that belong to this subcategory (including nested sub-sub categories)
  const allCats1 = await getAllCategories();
  const childIds = allCats1.filter((c) => c.parentCategoryId === subId).map((c) => c.id);
  const allSubIds = [subId, ...childIds]; // current sub + its children

  const [products, allCats, socials, footerContacts] = await Promise.all([
    getProducts({ subcategoryIds: allSubIds }),
    getAllCategories(),
    getSocialLinks(),
    getFooterContacts(),
  ]);

  const catMap = new Map(allCats.map((c) => [c.id, c]));
  const siblings = allCats.filter((c) => c.parentCategoryId === mainId && c.id !== subId);
  // Sub-sub categories of current subcategory
  const subSubs = allCats.filter((c) => c.parentCategoryId === subId);

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      {/* Hero header */}
      <section className="relative pt-24 pb-12 bg-teal-gradient overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.15),transparent_60%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
          <div className="text-white">
            <div className="text-xs text-teal-100 mb-2">
              <Link href="/" className="hover:underline">Home</Link>
              <span className="mx-2">/</span>
              <Link href={`/category/${mainId}`} className="hover:underline">{mainCat.name}</Link>
              <span className="mx-2">/</span>
              <span className="text-white">{subCat.name}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">{subCat.name}</h1>
            <p className="text-teal-100 max-w-2xl">{subCat.description}</p>
            <p className="text-amber-300 text-sm font-semibold mt-3">{products.length} machines available</p>
          </div>
        </div>
      </section>

      {/* Sibling subcategories */}
      {siblings.length > 0 && (
        <section className="py-6 border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-3">Other sub-categories in {mainCat.name}</p>
            <div className="flex flex-wrap gap-2">
              {siblings.map((s) => (
                <Link
                  key={s.id}
                  href={`/category/${mainId}/${s.id}`}
                  className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-700 transition-colors"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sub-sub categories (nested) */}
      {subSubs.length > 0 && (
        <section className="py-6 border-b border-slate-100 bg-teal-50/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <p className="text-xs text-teal-600 uppercase tracking-wide mb-3 font-semibold">Sub-categories in {subCat.name}</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {subSubs.map((ssc) => {
                const count = products.filter((p) => p.subcategoryId === ssc.id).length;
                return (
                  <Link
                    key={ssc.id}
                    href={`/category/${mainId}/${ssc.id}`}
                    className="p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-300 hover:shadow-md transition-all"
                  >
                    <h3 className="font-semibold text-sm text-slate-800">{ssc.name}</h3>
                    <p className="text-xs text-slate-400 mt-1">{count} machines</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Products grid */}
      <section className="py-12 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {products.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <p className="text-lg font-medium mb-2">No machines in this sub-category yet.</p>
              <p>Check back soon or contact us for custom requirements.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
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
                        <PlaceholderImage color={sub?.color || "teal"} model={p.model} name={p.name} icon={sub?.icon} />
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
          )}
        </div>
      </section>

      <Footer socials={socials} contacts={footerContacts} />
    </main>
  );
}
export function generateStaticParams() { return [{ mainId: "__any__", subId: "__any__" }]; }
