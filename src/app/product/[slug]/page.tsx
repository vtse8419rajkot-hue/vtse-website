import { notFound } from "next/navigation";
import Link from "next/link";
import { getProductById, getRelatedProducts, getAllCategories, incrementViewCount } from "@/lib/data";
import { db } from "@/lib/db";
import { VTSE } from "@/lib/constants";
import { PlaceholderImage, Stars } from "@/components/site/helpers";
import ProductDetailClient from "@/components/product/ProductDetailClient";
import ProductGallery from "@/components/product/ProductGallery";
import ProductLongDescription from "@/components/product/ProductLongDescription";

export const dynamic = "force-dynamic";

// Helper: create SEO-friendly slug from product name
function createSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
    .slice(0, 80);
}

// Helper: get absolute URL for OG image
function getAbsoluteImageUrl(img: string): string | null {
  if (!img) return null;
  if (img.startsWith("data:")) return null;
  if (img.startsWith("http")) return img;
  return `https://www.vke-vidhi.com${img.startsWith("/") ? "" : "/"}${img}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await findProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  const imgs = Array.isArray(product.images) ? product.images : [];
  let ogImage = `https://www.vke-vidhi.com/api/og-image?id=${product.id}`;
  for (const img of imgs) {
    const absUrl = getAbsoluteImageUrl(img);
    if (absUrl) { ogImage = absUrl; break; }
  }
  const canonicalUrl = `https://www.vke-vidhi.com/product/${createSlug(product.name)}`;
  return {
    title: `${product.name} (${product.model})`,
    description: product.shortDesc,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${product.name} (${product.model})`,
      description: product.shortDesc,
      url: canonicalUrl,
      siteName: "VTSE",
      images: [{ url: ogImage, width: 1200, height: 630, alt: product.name }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.shortDesc,
      images: [ogImage],
    },
  };
}

// Find product by slug (try to match slug to product name)
async function findProductBySlug(slug: string) {
  const allProducts = await db.product.findMany({ where: { active: true } });
  // Try exact slug match
  for (const p of allProducts) {
    if (createSlug(p.name) === slug) return p;
  }
  // Try partial match (first 40 chars)
  for (const p of allProducts) {
    if (createSlug(p.name).startsWith(slug.slice(0, 40))) return p;
  }
  // Try by ID (backward compatible)
  const byId = allProducts.find((p) => p.id === slug);
  return byId || null;
}

export default async function ProductSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await findProductBySlug(slug);
  if (!product) notFound();
  incrementViewCount(product.id);

  const [related, allCats] = await Promise.all([
    getRelatedProducts(product.id, product.subcategoryId),
    getAllCategories(),
  ]);
  const catMap = new Map(allCats.map((c) => [c.id, c]));
  const mainCat = catMap.get(product.mainCategoryId);
  const subCat = catMap.get(product.subcategoryId);
  const whatsappMsg = `Hello VTSE, I'm interested in ${product.name} (${product.model}). Capacity: ${product.capacity}. Please share details and quotation.`;

  return (
    <main className="min-h-screen flex flex-col bg-background pt-20">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-4 text-sm text-slate-500">
        <Link href="/" className="hover:text-teal-700">Home</Link>
        <span className="mx-2">/</span>
        {mainCat && (<><Link href={`/category/${mainCat.id}`} className="hover:text-teal-700">{mainCat.name}</Link><span className="mx-2">/</span></>)}
        {subCat && <span className="text-slate-700">{subCat.name}</span>}
      </div>

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-16 grid lg:grid-cols-2 gap-8">
        <ProductGallery
          images={Array.isArray(product.images) ? product.images : []}
          model={product.model}
          name={product.name}
          color={subCat?.color || "teal"}
          icon={subCat?.icon || "CookingPot"}
          badge={product.badge}
        />
        <div className="space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Stars rating={product.rating} size={16} />
              <span className="text-sm font-medium text-teal-700">{product.rating.toFixed(1)}</span>
              <span className="text-xs text-slate-400">• {product.viewCount} views</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-1">{product.name}</h1>
            <p className="text-sm font-mono text-slate-500">Model: {product.model}</p>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <h2 className="font-bold text-slate-900 mb-2 text-sm uppercase tracking-wide text-teal-600">Short Details</h2>
            <p className="text-slate-600 leading-relaxed text-sm">{product.shortDesc}</p>
          </div>
          <ProductLongDescription fullDesc={product.fullDesc} />
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Key Specifications</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] uppercase tracking-wide text-slate-400">Capacity</div><div className="font-semibold text-sm text-slate-800">{product.capacity}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] uppercase tracking-wide text-slate-400">Power</div><div className="font-semibold text-sm text-slate-800">{product.power}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] uppercase tracking-wide text-slate-400">Warranty</div><div className="font-semibold text-sm text-slate-800">{product.warranty}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100"><div className="text-[10px] uppercase tracking-wide text-slate-400">Stock</div><div className="font-semibold text-sm text-slate-800">{product.stockStatus}</div></div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <ProductDetailClient product={product} whatsappMsg={whatsappMsg} />
          </div>
          {product.techSpecs && product.techSpecs.length > 0 && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Technical Specifications</h2>
              <div className="rounded-xl border border-border overflow-hidden">
                {product.techSpecs.map((s: any, i: number) => (
                  <div key={i} className={`flex ${i % 2 === 0 ? "bg-slate-50" : "bg-card"}`}>
                    <div className="w-1/2 px-4 py-2.5 text-sm font-medium text-slate-700">{s[0]}</div>
                    <div className="w-1/2 px-4 py-2.5 text-sm text-slate-600">{s[1]}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {product.keyFeatures && product.keyFeatures.length > 0 && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Key Features</h2>
              <ul className="space-y-2">
                {product.keyFeatures.map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600"><span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-1.5 shrink-0" />{f}</li>
                ))}
              </ul>
            </div>
          )}
          {(product.youtubeUrl || product.videoUrl) && (
            <div className="p-5 rounded-xl bg-purple-50/50 border border-purple-100">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-purple-600">Demo Video</h2>
              {product.youtubeUrl ? (
                <div className="relative aspect-video rounded-xl overflow-hidden shadow-lg">
                  <iframe src={product.youtubeUrl.replace(/watch\?v=/, "embed/").replace(/youtu\.be\//, "youtube.com/embed/")} title={`${product.name} demo`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="w-full h-full" />
                </div>
              ) : (
                <div className="aspect-video rounded-xl overflow-hidden shadow-lg"><video src={product.videoUrl} controls className="w-full h-full bg-black" /></div>
              )}
            </div>
          )}
          {Array.isArray(product.faqs) && product.faqs.length > 0 && (
            <div className="p-5 rounded-xl bg-blue-50/50 border border-blue-100">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-blue-600">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {product.faqs.map((faq: any, i: number) => (
                  <div key={i} className="p-3 rounded-lg bg-white border border-blue-100"><h3 className="font-semibold text-sm text-slate-800 mb-1">Q: {faq.q}</h3><p className="text-sm text-slate-600">{faq.a}</p></div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="bg-slate-50 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Related Machines</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {related.map((rp) => {
                const rsub = catMap.get(rp.subcategoryId);
                const slug = createSlug(rp.name);
                return (
                  <Link key={rp.id} href={`/product/${slug}`} className="group bg-card rounded-xl overflow-hidden border border-border hover:shadow-lg transition-all">
                    <div className="aspect-square bg-slate-100">
                      {Array.isArray(rp.images) && rp.images.length > 0 && rp.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={rp.images[0]} alt={rp.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <PlaceholderImage color={rsub?.color || "teal"} model={rp.model} name={rp.name} icon={rsub?.icon} />
                      )}
                    </div>
                    <div className="p-3">
                      <h3 className="font-medium text-sm text-slate-800 line-clamp-2 group-hover:text-teal-700">{rp.name}</h3>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">{rp.model}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{rp.capacity} • {rp.power}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
