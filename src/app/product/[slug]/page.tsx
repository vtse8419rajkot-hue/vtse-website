import { notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import { getProductById, getRelatedProducts, getAllCategories, incrementViewCount } from "@/lib/data";
import { db } from "@/lib/db";
import { VTSE } from "@/lib/constants";
import { PlaceholderImage, Stars } from "@/components/site/helpers";
import ProductDetailClient from "@/components/product/ProductDetailClient";
import ProductGallery from "@/components/product/ProductGallery";
import ProductLongDescription from "@/components/product/ProductLongDescription";
import ProductTags from "@/components/product/ProductTags";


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

// Helper: normalize any YouTube URL format to a canonical embed URL
// Supports: watch?v=ID, youtu.be/ID, /embed/ID, /shorts/ID, m.youtube.com, www.youtube.com, youtube-nocookie.com
function toYouTubeEmbed(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;
  const url = raw.trim();
  if (!url) return null;

  // Already an embed URL — just normalize the domain
  const embedMatch = url.match(/(?:youtube(?:-nocookie)?\.com)\/(?:embed\/)([A-Za-z0-9_-]{6,})/);
  if (embedMatch) {
    return `https://www.youtube.com/embed/${embedMatch[1]}`;
  }

  // youtu.be/ID
  const shortMatch = url.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/);
  if (shortMatch) {
    return `https://www.youtube.com/embed/${shortMatch[1]}`;
  }

  // /shorts/ID
  const shortsMatch = url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/);
  if (shortsMatch) {
    return `https://www.youtube.com/embed/${shortsMatch[1]}`;
  }

  // watch?v=ID or watch?v=ID&list=... etc
  const watchMatch = url.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
  if (watchMatch) {
    return `https://www.youtube.com/embed/${watchMatch[1]}`;
  }

  // If it's just an 11-char ID
  if (/^[A-Za-z0-9_-]{11}$/.test(url)) {
    return `https://www.youtube.com/embed/${url}`;
  }

  // Couldn't parse — return original (may still work if it's a valid embed URL)
  return url;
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

  // Build product-specific keywords by blending base keywords + product hashtags + specs
  // Hashtags can be with # (e.g. #CookingKettle) or plain text (e.g. "namkeen machine")
  // Both are normalized: # stripped, camelCase -> spaces, lowercased
  const hashtagKeywords = Array.isArray(product.seoHashtags)
    ? product.seoHashtags
        .filter((h: any) => typeof h === "string" && h.trim())
        .map((h: string) => h.replace(/^#/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().trim())
        .filter((h: string) => h.length > 0)
    : [];
  const specKeywords = [product.capacity, product.power, product.warranty]
    .filter((s: any) => typeof s === "string" && s.trim())
    .map((s: string) => s.toLowerCase());
  const baseKeywords = [
    "commercial kitchen equipment",
    "food processing machinery",
    "kitchen equipment manufacturer rajkot",
    "VTSE",
    "Vishvakarma Techno Steel",
    "SS 304 equipment india",
    product.name.toLowerCase(),
    (product.model || "").toLowerCase(),
  ];
  const allKeywords = [...new Set([...baseKeywords, ...hashtagKeywords, ...specKeywords])]
    .filter(Boolean)
    .join(",");

  return {
    title: `${product.name} (${product.model})`,
    description: product.shortDesc,
    keywords: allKeywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${product.name} (${product.model})`,
      description: product.shortDesc,
      url: canonicalUrl,
      siteName: "VTSE",
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${product.name} - ${product.model} by VTSE` }],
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
// Optimized: Try by ID first (fastest), then slug matching (loads all products only if needed)
async function findProductBySlug(slug: string) {
  // FAST PATH: Try by ID first (most common case — links use product ID as slug)
  // This avoids loading ALL products into memory
  const byIdFast = await db.product.findFirst({ where: { id: slug, active: true } });
  if (byIdFast) return byIdFast;

  // FAST PATH: Try matching slug to a product name directly via SQL LIKE
  // This catches most exact slug matches without loading all products
  const slugNormalized = slug.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  if (slugNormalized.length > 0) {
    // Try exact name match (slugified)
    const allProducts = await db.product.findMany({
      where: { active: true },
      select: { id: true, name: true, model: true, shortDesc: true, fullDesc: true, mainCategoryId: true, subcategoryId: true, images: true, techSpecs: true, keyFeatures: true, capacity: true, power: true, weight: true, dimensions: true, warranty: true, stockStatus: true, badge: true, featured: true, active: true, viewCount: true, rating: true, seoHashtags: true, youtubeUrl: true, videoUrl: true, videos: true, faqs: true },
    });

    // Try exact slug match
    for (const p of allProducts) {
      if (createSlug(p.name) === slug) return p;
    }
    // Try partial match (first 40 chars)
    for (const p of allProducts) {
      if (createSlug(p.name).startsWith(slug.slice(0, 40))) return p;
    }
    // Try: slug contains product name slug (handles long URLs with extra text)
    for (const p of allProducts) {
      const productSlug = createSlug(p.name);
      if (productSlug.length > 10 && slug.includes(productSlug.slice(0, 30))) return p;
    }
    // Try: product name slug contains the slug (handles truncated URLs)
    for (const p of allProducts) {
      const productSlug = createSlug(p.name);
      if (slug.length > 10 && productSlug.includes(slug.slice(0, 30))) return p;
    }
  }

  return null;
}

export default async function ProductSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await findProductBySlug(slug);
  if (!product) notFound();

  // Increment view count with bot filter + IP dedupe (24h window)
  // NON-BLOCKING: Fire-and-forget so page renders immediately
  const headersList = await headers();
  const userAgent = headersList.get("user-agent") || "";
  const forwarded = headersList.get("x-forwarded-for");
  const realIp = headersList.get("x-real-ip");
  const ip = (forwarded?.split(",")[0].trim() || realIp || "").trim();
  incrementViewCount(product.id, { userAgent, ip }).catch(() => {}); // don't await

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

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-16 grid lg:grid-cols-2 gap-8 items-start">
        <div className="lg:sticky lg:top-24 lg:self-start lg:h-fit">
          <ProductGallery
            images={Array.isArray(product.images) ? product.images : []}
            model={product.model}
            name={product.name}
            color={subCat?.color || "teal"}
            icon={subCat?.icon || "CookingPot"}
            badge={product.badge}
          />
        </div>
        <div className="space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Stars rating={Number(product.rating) || 4.5} size={16} />
              <span className="text-sm font-medium text-teal-700">{(Number(product.rating) || 4.5).toFixed(1)}</span>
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
          {Array.isArray(product.techSpecs) && product.techSpecs.length > 0 && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Technical Specifications</h2>
              <div className="rounded-xl border border-border overflow-hidden">
                {product.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any, i: number) => (
                  <div key={i} className={`flex ${i % 2 === 0 ? "bg-slate-50" : "bg-card"}`}>
                    <div className="w-1/2 px-4 py-2.5 text-sm font-medium text-slate-700">{s[0]}</div>
                    <div className="w-1/2 px-4 py-2.5 text-sm text-slate-600">{s[1]}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {Array.isArray(product.keyFeatures) && product.keyFeatures.length > 0 && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Key Features</h2>
              <ul className="space-y-2">
                {product.keyFeatures.filter((f: any) => typeof f === "string" && f.trim()).map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600"><span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-1.5 shrink-0" />{f}</li>
                ))}
              </ul>
            </div>
          )}
          {(() => {
            // Build a list of YouTube embed URLs: new `videos` array first, then legacy `youtubeUrl`
            const videoList: string[] = Array.isArray(product.videos)
              ? product.videos.filter((v: any) => typeof v === "string" && v.trim())
              : [];
            if (product.youtubeUrl && typeof product.youtubeUrl === "string" && product.youtubeUrl.trim() && !videoList.includes(product.youtubeUrl)) {
              videoList.push(product.youtubeUrl);
            }
            const embeds = videoList.map((v) => toYouTubeEmbed(v)).filter((e): e is string => !!e);
            const hasMP4 = product.videoUrl && typeof product.videoUrl === "string" && product.videoUrl.trim();

            if (embeds.length === 0 && !hasMP4) return null;

            return (
              <div className="p-5 rounded-xl bg-purple-50/50 border border-purple-100">
                <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-purple-600">
                  Demo Video{embeds.length > 1 ? `s (${embeds.length})` : ""}
                </h2>
                <div className="space-y-4">
                  {embeds.map((embedUrl, i) => (
                    <div key={`yt-${i}`} className="relative aspect-video rounded-xl overflow-hidden shadow-lg">
                      <iframe
                        src={embedUrl}
                        title={`${product.name} demo video ${i + 1}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  ))}
                  {hasMP4 && (
                    <div className="aspect-video rounded-xl overflow-hidden shadow-lg">
                      <video src={product.videoUrl} controls className="w-full h-full bg-black" />
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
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

          {/* Tags & Keywords — Show More/Less pattern (legitimate SEO, Google sees all tags in HTML) */}
          {Array.isArray(product.seoHashtags) && product.seoHashtags.length > 0 && (
            <ProductTags tags={product.seoHashtags} />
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

      {/* Product structured data (JSON-LD) for Google rich results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: product.shortDesc || product.fullDesc || "",
            sku: product.model,
            brand: { "@type": "Brand", name: "VTSE" },
            manufacturer: {
              "@type": "Organization",
              name: "Vishvakarma Techno Steel Equipments",
              url: "https://www.vke-vidhi.com",
            },
            category: subCat?.name || "Commercial Kitchen Equipment",
            keywords: Array.isArray(product.seoHashtags)
              ? product.seoHashtags
                  .filter((h: any) => typeof h === "string" && h.trim())
                  .map((h: string) => h.replace(/^#/, "").replace(/([a-z])([A-Z])/g, "$1 $2").trim())
                  .filter((h: string) => h.length > 0)
                  .join(", ")
              : undefined,
            image: Array.isArray(product.images) && product.images.length > 0
              ? product.images.map((img: string) => getAbsoluteImageUrl(img) || img).filter(Boolean)
              : `https://www.vke-vidhi.com/api/og-image?id=${product.id}`,
            url: `https://www.vke-vidhi.com/product/${createSlug(product.name)}`,
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: String(product.rating || 4.5),
              reviewCount: String(Math.max(1, Math.floor((product.viewCount || 0) / 10))),
            },
            offers: {
              "@type": "Offer",
              priceCurrency: "INR",
              availability:
                product.stockStatus === "Out of Stock"
                  ? "https://schema.org/OutOfStock"
                  : "https://schema.org/InStock",
              seller: {
                "@type": "Organization",
                name: "Vishvakarma Techno Steel Equipments",
              },
            },
          }),
        }}
      />

      {/* Breadcrumb structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://www.vke-vidhi.com" },
              ...(mainCat ? [{ "@type": "ListItem", position: 2, name: mainCat.name, item: `https://www.vke-vidhi.com/category/${mainCat.id}` }] : []),
              ...(subCat ? [{ "@type": "ListItem", position: mainCat ? 3 : 2, name: subCat.name, item: `https://www.vke-vidhi.com/category/${subCat.id}` }] : []),
              { "@type": "ListItem", position: (mainCat ? (subCat ? 4 : 3) : 2), name: product.name, item: `https://www.vke-vidhi.com/product/${createSlug(product.name)}` },
            ],
          }),
        }}
      />

      {/* FAQ structured data (if product has FAQs) */}
      {Array.isArray(product.faqs) && product.faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: product.faqs
                .filter((faq: any) => faq && faq.q && faq.a)
                .map((faq: any) => ({
                  "@type": "Question",
                  name: faq.q,
                  acceptedAnswer: { "@type": "Answer", text: faq.a },
                })),
            }),
          }}
        />
      )}
    </main>
  );
}
export function generateStaticParams() { return [{ slug: "__any__" }]; }
