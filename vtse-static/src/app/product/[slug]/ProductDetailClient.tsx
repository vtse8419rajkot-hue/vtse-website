"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

import { ArrowRight, ShoppingCart, MessageCircle, Phone, CheckCircle2, Loader2, QrCode, X, Download, Printer, Copy, Check, ExternalLink } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import ProductGallery from "@/components/product/ProductGallery";
import { PlaceholderImage, Stars } from "@/components/site/helpers";
import { fetchAPI, postAPI, createSlug, toYouTubeEmbed, getProductImageUrl } from "@/lib/api";
import { VTSE } from "@/lib/constants";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import AdSenseAd from "@/components/site/AdSenseAd";

export default function ProductDetailClient() {
  
  // Extract slug from the actual URL path: /product/<slug>
  const slug = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean)[1] || '' : '';

  const [product, setProduct] = useState<any | null>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (!slug) return;
    setLoading(true);

    // Optimized: Fetch categories, products list, AND try product by ID — all in parallel.
    // This avoids sequential waiting and makes the page load much faster.
    Promise.all([
      fetchAPI<any[]>("/api/categories").catch(() => []),
      fetchAPI<any[]>("/api/products/list").catch(() => []),
      fetchAPI<any>(`/api/products/${encodeURIComponent(slug)}`).catch(() => null),
    ])
      .then(async ([cats, allProducts, directProduct]) => {
        if (!mounted) return;
        setCategories(cats);

        let p: any = directProduct;

        // If not found by ID directly, check if there's a CUSTOM SLUG for this URL
        // (admin-set custom link name stored in Cloudflare KV via _worker.js API).
        // This MUST be checked before the auto-slug matching, because custom slugs
        // are admin-defined and don't follow the createSlug(name) pattern.
        if (!p && slug) {
          try {
            const slugResp = await fetch(`/api/admin/slug-lookup/${slug}`).catch(() => null);
            if (slugResp && slugResp.ok) {
              const slugData = await slugResp.json();
              if (slugData.productId) {
                p = await fetchAPI<any>(`/api/products/${slugData.productId}`).catch(() => null);
              }
            }
          } catch {}
        }

        // If not found by custom slug, search the lightweight list by slugified name
        if (!p && Array.isArray(allProducts) && allProducts.length > 0) {
          const match = allProducts.find((item: any) => {
            const pSlug = (item.name || "")
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, "")
              .replace(/\s+/g, "-")
              .replace(/-+/g, "-")
              .trim()
              .slice(0, 80);
            return pSlug === slug;
          });
          if (match) {
            try {
              p = await fetchAPI<any>(`/api/products/${match.id}`);
            } catch {
              p = null;
            }
          }
        }

        if (!mounted) return;

        if (!p) {
          setError("Product not found");
          setProduct(null);
        } else {
          setProduct(p);
          // If this product has a custom slug AND the current URL doesn't use it,
          // update the browser address bar to show the custom URL (without page reload).
          // This ensures users see the clean custom URL (e.g. /product/chapati-machine-1000)
          // even if they clicked a link using the product ID or auto-slug.
          if (p.id && typeof window !== "undefined") {
            try {
              const slugResp = await fetch(`/api/admin/slug-lookup-by-id/${p.id}`).catch(() => null);
              if (slugResp && slugResp.ok) {
                const slugData = await slugResp.json();
                if (slugData.slug && slugData.slug !== slug) {
                  const newUrl = `/product/${slugData.slug}`;
                  if (window.location.pathname !== newUrl) {
                    window.history.replaceState(null, "", newUrl);
                  }
                }
              }
            } catch {}
          }
          // Related = admin-selected relatedIds if present, otherwise fallback to same subcategory
          const adminRelated = Array.isArray(p.relatedIds) ? p.relatedIds : [];
          let rels: any[] = [];
          if (adminRelated.length > 0) {
            rels = adminRelated
              .map((rid: string) => (allProducts || []).find((rp) => rp.id === rid))
              .filter((rp: any) => rp && rp.id !== p.id)
              .slice(0, 8);
          }
          if (rels.length === 0) {
            rels = (allProducts || [])
              .filter((rp) => rp.subcategoryId === p.subcategoryId && rp.id !== p.id)
              .slice(0, 8);
          }
          setRelated(rels);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [slug]);

  if (loading) {
    return (
      <main className="min-h-screen flex flex-col" style={{ background: "var(--background)" }}>
        <Navbar />
        <div className="flex-1 flex items-center justify-center py-32">
          <div className="text-center">
            <Loader2 className="w-12 h-12 text-teal-600 animate-spin mx-auto mb-4" />
            <p className="text-slate-500 text-sm">Loading product details…</p>
          </div>
        </div>
        <Footer socials={[]} contacts={[]} />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen flex flex-col" style={{ background: "var(--background)" }}>
        <Navbar />
        <div className="flex-1 flex items-center justify-center py-32">
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900 mb-2">Product not found</p>
            <p className="text-slate-500 mb-6">{error || "The product you're looking for doesn't exist."}</p>
            <Link href="/" className="inline-flex items-center gap-2 bg-teal-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-teal-700 transition-colors">
              <ArrowRight size={18} /> Back to Home
            </Link>
          </div>
        </div>
        <Footer socials={[]} contacts={[]} />
      </main>
    );
  }

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const mainCat = catMap.get(product.mainCategoryId);
  const subCat = catMap.get(product.subcategoryId);
  const rating = Number(product.rating) || 4.5;
  const viewCount = Number(product.viewCount) || 0;

  // Build WhatsApp quote message
  const waQuoteMsg = `Hello VTSE, I'm interested in *${encodeURIComponent(product.name)}* (${encodeURIComponent(product.model || "")}). Capacity: ${encodeURIComponent(product.capacity || "")}. Please share details and quotation.`;

  // Quote form state — local component below
  const images = Array.isArray(product.images) ? product.images : [];
  // Normalize techSpecs: accept both [label, value] arrays (old seed format)
  // and {label, value} objects (admin form format). Always render as {label, value}.
  const techSpecs = (Array.isArray(product.techSpecs) ? product.techSpecs : [])
    .map((s: any) => {
      if (Array.isArray(s)) return { label: s[0], value: s[1] };
      if (s && typeof s === "object") return { label: s.label, value: s.value };
      return null;
    })
    .filter((s: any) => s && s.label && s.value);
  const keyFeatures = Array.isArray(product.keyFeatures)
    ? product.keyFeatures.filter((f: any) => typeof f === "string" && f.trim())
    : [];
  const seoHashtags = Array.isArray(product.seoHashtags) ? product.seoHashtags : [];
  const faqs = Array.isArray(product.faqs)
    ? product.faqs.filter((f: any) => f && f.q && f.a)
    : [];

  // Videos
  const videoList: string[] = Array.isArray(product.videos)
    ? product.videos.filter((v: any) => typeof v === "string" && v.trim())
    : [];
  if (product.youtubeUrl && typeof product.youtubeUrl === "string" && product.youtubeUrl.trim() && !videoList.includes(product.youtubeUrl)) {
    videoList.push(product.youtubeUrl);
  }
  const embeds = videoList.map((v) => toYouTubeEmbed(v)).filter((e): e is string => !!e);
  const hasMP4 = product.videoUrl && typeof product.videoUrl === "string" && product.videoUrl.trim();

  return (
    <main className="min-h-screen flex flex-col pt-20" style={{ background: "var(--background)" }}>
      <Navbar />
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-4 text-sm text-slate-500">
        <Link href="/" className="hover:text-teal-700">Home</Link>
        <span className="mx-2">/</span>
        {mainCat && (<><Link href={`/machines?category=${encodeURIComponent(mainCat.name)}`} className="hover:text-teal-700">{mainCat.name}</Link><span className="mx-2">/</span></>)}
        {subCat && <span className="text-slate-700">{subCat.name}</span>}
      </div>

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-16 grid lg:grid-cols-2 gap-8 items-start">
        <div className="lg:sticky lg:top-24 lg:self-start lg:h-fit">
          <ProductGallery
            images={images}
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
              <Stars rating={rating} size={16} />
              <span className="text-sm font-medium text-teal-700">{rating.toFixed(1)}</span>
              <span className="text-xs text-slate-400">• {viewCount} views</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-1">{product.name}</h1>
            <p className="text-sm font-mono text-slate-500">Model: {product.model}</p>
          </div>

          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <h2 className="font-bold text-slate-900 mb-2 text-sm uppercase tracking-wide text-teal-600">Short Details</h2>
            <p className="text-slate-600 leading-relaxed text-sm">{product.shortDesc}</p>
          </div>

          {product.fullDesc && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Description</h2>
              <div className={`overflow-hidden transition-all duration-300 ${showFullDesc ? "max-h-none" : "max-h-[120px]"}`}>
                <p className="text-slate-600 leading-relaxed text-sm whitespace-pre-line">{product.fullDesc}</p>
              </div>
              {product.fullDesc.length > 200 && (
                <button onClick={() => setShowFullDesc(!showFullDesc)} className="mt-2 text-teal-600 text-sm font-semibold hover:text-teal-700">
                  {showFullDesc ? "Show Less ▲" : "Show More ▼"}
                </button>
              )}
            </div>
          )}

          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Key Specifications</h2>
            <div className="grid grid-cols-2 gap-3">
              <SpecCell label="Capacity" value={product.capacity} />
              <SpecCell label="Power" value={product.power} />
              <SpecCell label="Warranty" value={product.warranty} />
              <SpecCell label="Stock" value={product.stockStatus} />
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={`${VTSE.whatsapp}?text=${waQuoteMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold px-6 py-3.5 rounded-xl shadow-lg hover:shadow-amber-500/30 hover:scale-[1.02] transition-all"
            >
              <ShoppingCart size={18} /> Get Quote on WhatsApp
            </a>
            <a
              href={`tel:${VTSE.phoneRaw}`}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-teal-600 text-white font-semibold px-6 py-3.5 rounded-xl hover:bg-teal-700 transition-colors"
            >
              <Phone size={18} /> Call Now
            </a>
            <button
              onClick={() => setShowQR(true)}
              className="inline-flex items-center justify-center gap-2 bg-white border-2 border-slate-300 text-slate-700 font-semibold px-5 py-3.5 rounded-xl hover:border-teal-500 hover:text-teal-700 transition-colors"
              title="Generate QR Code for this product"
            >
              <QrCode size={18} /> QR Code
            </button>
          </div>

          {techSpecs.length > 0 && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Technical Specifications</h2>
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                {techSpecs.map((s: any, i: number) => (
                  <div key={i} className={`flex ${i % 2 === 0 ? "bg-slate-50" : "bg-white"}`}>
                    <div className="w-1/2 px-4 py-2.5 text-sm font-medium text-slate-700">{s.label}</div>
                    <div className="w-1/2 px-4 py-2.5 text-sm text-slate-600">{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {keyFeatures.length > 0 && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Key Features</h2>
              <ul className="space-y-2">
                {keyFeatures.filter((f: any) => typeof f === "string" && f.trim()).map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-1.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(embeds.length > 0 || hasMP4) && (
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
          )}

          {faqs.length > 0 && (
            <div className="p-5 rounded-xl bg-blue-50/50 border border-blue-100">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-blue-600">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {faqs.map((faq: any, i: number) => (
                  <div key={i} className="p-3 rounded-lg bg-white border border-blue-100">
                    <h3 className="font-semibold text-sm text-slate-800 mb-1">Q: {faq.q}</h3>
                    <p className="text-sm text-slate-600">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hashtags / SEO tags */}
          {seoHashtags.length > 0 && (
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">Tags & Keywords</h2>
              <div className={`overflow-hidden transition-all duration-300 ${showAllTags ? "max-h-none" : "max-h-[96px]"}`}>
                <div className="flex flex-wrap gap-1.5">
                  {seoHashtags.map((tag: string, i: number) => (
                    <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                      {tag.startsWith("#") ? tag : `#${tag}`}
                    </span>
                  ))}
                </div>
              </div>
              {seoHashtags.length > 8 && (
                <button onClick={() => setShowAllTags(!showAllTags)} className="mt-2 text-teal-600 text-sm font-semibold hover:text-teal-700">
                  {showAllTags ? "Show Less ▲" : `Show More (${seoHashtags.length}) ▼`}
                </button>
              )}
            </div>
          )}

          {/* Quick quote form */}
          <QuickQuoteForm
            productName={product.name}
            productModel={product.model}
            onSubmit={async (form) => {
              await postAPI("/api/quote", {
                ...form,
                message: `Inquiry for ${product.name} (${product.model}). ${form.message || ""}`,
              });
              const waMsg = `*Product Inquiry - VTSE*%0A%0A*Product:* ${encodeURIComponent(product.name)} (${encodeURIComponent(product.model || "")})%0A*Name:* ${encodeURIComponent(form.name)}%0A*Mobile:* ${encodeURIComponent(form.mobile)}%0A*City:* ${encodeURIComponent(form.city || "")}%0A%0A*Message:*%0A${encodeURIComponent(form.message || "")}`;
              window.open(`${VTSE.whatsapp}?text=${waMsg}`, "_blank", "noopener,noreferrer");
              setSubmitted(true);
              setTimeout(() => setSubmitted(false), 4000);
            }}
            submitted={submitted}
          />
        </div>
      </div>

      {related.length > 0 && (
        <section className="bg-slate-50 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Related Machines</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {related.map((rp) => {
                const rsub = catMap.get(rp.subcategoryId);
                const slug = rp.id; // use product ID — worker resolves it + redirects to custom slug if set
                return (
                  <Link
                    key={rp.id}
                    href={`/product/${slug}`}
                    className="group bg-white rounded-xl overflow-hidden border border-slate-200 hover:shadow-lg transition-all"
                  >
                    <div className="aspect-square bg-slate-100">
                      {(() => {
                        const rImg = rp.imageUrl
                          ? `https://vtse-api.vtse-rjt.workers.dev${rp.imageUrl}`
                          : (Array.isArray(rp.images) && rp.images.length > 0 && rp.images[0]
                            ? rp.images[0]
                            : (rp.id ? `https://vtse-api.vtse-rjt.workers.dev/api/products/${rp.id}/image` : null));
                        return rImg ? <img src={rImg} alt={rp.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <PlaceholderImage color={rsub?.color || "teal"} model={rp.model} name={rp.name} icon={rsub?.icon} />;
                      })()}
                    </div>
                    <div className="p-3">
                      <h3 className="font-medium text-sm text-slate-800 line-clamp-2 group-hover:text-teal-700">{rp.name}</h3>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">{rp.model}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{rp.capacity} {rp.power ? `• ${rp.power}` : ""}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Google AdSense — auto ad placement */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <AdSenseAd />
      </div>
      <Footer socials={[]} contacts={[]} />

      {/* Product structured data (JSON-LD) */}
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
            manufacturer: { "@type": "Organization", name: "Vishvakarma Techno Steel Equipments" },
            category: subCat?.name || "Commercial Kitchen Equipment",
            image: Array.isArray(product.images) ? product.images : [],
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: String(rating),
              reviewCount: String(Math.max(1, Math.floor(viewCount / 10))),
            },
            offers: {
              "@type": "Offer",
              priceCurrency: "INR",
              availability:
                product.stockStatus === "Out of Stock"
                  ? "https://schema.org/OutOfStock"
                  : "https://schema.org/InStock",
              seller: { "@type": "Organization", name: "Vishvakarma Techno Steel Equipments" },
            },
          }),
        }}
      />

      {/* FAQ structured data */}
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faqs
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

      {/* ─── QR Code Modal ─── */}
      {showQR && (
        <ProductQRModal
          productName={product.name}
          productModel={product.model}
          productId={product.id}
          onClose={() => setShowQR(false)}
        />
      )}
    </main>
  );
}

// ═══════════════════════════════════════════════════════════════
// Product QR Modal — generate / download / print QR for THIS product
// ═══════════════════════════════════════════════════════════════

function ProductQRModal({
  productName,
  productModel,
  productId,
  onClose,
}: {
  productName: string;
  productModel: string;
  productId: string;
  onClose: () => void;
}) {
  const qrRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const productUrl = `https://www.vke-vidhi.com/product/${productId}`;

  const downloadPNG = () => {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) return;

    const size = 1024;
    const padding = 80;
    const qrSize = size - padding * 2;
    const composite = document.createElement("canvas");
    composite.width = size;
    composite.height = size + 160;
    const ctx = composite.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, composite.width, composite.height);

    ctx.fillStyle = "#0F2B23";
    ctx.font = "bold 44px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Scan for more details", composite.width / 2, 60);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, padding, 120, qrSize, qrSize);

    ctx.fillStyle = "#0d6b6b";
    ctx.font = "bold 28px Arial, sans-serif";
    const name = productName.length > 50 ? productName.substring(0, 47) + "..." : productName;
    ctx.fillText(name, composite.width / 2, composite.height - 80);

    ctx.fillStyle = "#666666";
    ctx.font = "20px Arial, sans-serif";
    ctx.fillText(productModel || "", composite.width / 2, composite.height - 40);

    composite.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `QR-${(productModel || productId).replace(/[^a-zA-Z0-9]/g, "_")}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  const printQR = () => {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");

    const printWindow = window.open("", "_blank", "width=600,height=800");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>QR Code — ${productName}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; padding: 40px; text-align: center; }
          .header { font-size: 28px; font-weight: bold; color: #0F2B23; margin-bottom: 20px; }
          .qr-container { display: flex; justify-content: center; margin: 20px 0; }
          .qr-container img { width: 400px; height: 400px; }
          .product-name { font-size: 18px; font-weight: bold; color: #0d6b6b; margin-top: 20px; }
          .product-model { font-size: 14px; color: #666; margin-top: 5px; }
          .url { font-size: 12px; color: #999; margin-top: 15px; word-break: break-all; }
          .footer { margin-top: 30px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 15px; }
        </style>
      </head>
      <body>
        <div class="header">Scan for more details</div>
        <div class="qr-container"><img src="${dataUrl}" alt="QR Code" /></div>
        <div class="product-name">${productName}</div>
        <div class="product-model">Model: ${productModel || "—"}</div>
        <div class="url">${productUrl}</div>
        <div class="footer">Vishvakarma Techno Steel Equipments (VTSE) — www.vke-vidhi.com</div>
        <script>window.onload = function() { window.print(); };</script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(productUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
              <QrCode className="text-teal-700" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Product QR Code</h2>
              <p className="text-xs text-slate-500">Lifetime validity · Scan to view</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* QR Code */}
        <div className="p-6">
          <div
            ref={qrRef}
            className="flex flex-col items-center bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl border border-slate-200 mb-4"
          >
            <p className="text-lg font-bold text-slate-900 mb-3 text-center">
              Scan for more details
            </p>
            <div className="bg-white p-3 rounded-xl shadow-sm">
              <QRCodeCanvas
                value={productUrl}
                size={240}
                level="H"
                marginSize={2}
                includeMargin={true}
                fgColor="#0F2B23"
                bgColor="#ffffff"
              />
            </div>
            <p className="mt-3 text-sm font-semibold text-teal-700 text-center line-clamp-2">
              {productName}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">{productModel}</p>
          </div>

          {/* URL */}
          <div className="mb-4 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs text-slate-600 truncate">{productUrl}</code>
              <button onClick={copyUrl} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 shrink-0" title="Copy URL">
                {copied ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
              </button>
              <a href={productUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 shrink-0" title="Open">
                <ExternalLink size={12} />
              </a>
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={downloadPNG}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
            >
              <Download size={14} /> Download PNG
            </button>
            <button
              onClick={printQR}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border-2 border-teal-600 text-teal-700 text-xs font-semibold hover:bg-teal-50 transition-colors"
            >
              <Printer size={14} /> Print
            </button>
          </div>

          <p className="mt-3 text-[11px] text-slate-400 text-center">
            QR encodes the product URL — valid for lifetime. Page loads fast from Cloudflare CDN.
          </p>
        </div>
      </div>
    </div>
  );
}

function SpecCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
      <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className="font-semibold text-sm text-slate-800">{value || "—"}</div>
    </div>
  );
}

function QuickQuoteForm({
  productName,
  productModel,
  onSubmit,
  submitted,
}: {
  productName: string;
  productModel: string;
  onSubmit: (form: { name: string; mobile: string; city: string; message: string }) => Promise<void>;
  submitted: boolean;
}) {
  const [form, setForm] = useState({ name: "", mobile: "", city: "", message: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.mobile) {
      alert("Please fill in your name and mobile number");
      return;
    }
    setLoading(true);
    try {
      await onSubmit(form);
      setForm({ name: "", mobile: "", city: "", message: "" });
    } catch {
      alert("Failed to submit. Please try WhatsApp directly.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 rounded-xl bg-teal-gradient text-white">
      <h2 className="font-bold text-lg mb-1">Quick Quote — {productName}</h2>
      <p className="text-teal-100/80 text-xs mb-4">Model: {productModel}</p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Your Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            className="px-3 py-2.5 rounded-lg bg-white/15 border border-white/20 text-white placeholder-white/60 text-sm focus:outline-none focus:ring-2 focus:ring-white/40"
          />
          <input
            type="tel"
            placeholder="Mobile Number *"
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            required
            className="px-3 py-2.5 rounded-lg bg-white/15 border border-white/20 text-white placeholder-white/60 text-sm focus:outline-none focus:ring-2 focus:ring-white/40"
          />
        </div>
        <input
          type="text"
          placeholder="City"
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
          className="w-full px-3 py-2.5 rounded-lg bg-white/15 border border-white/20 text-white placeholder-white/60 text-sm focus:outline-none focus:ring-2 focus:ring-white/40"
        />
        <textarea
          placeholder="Message (optional)"
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          rows={2}
          className="w-full px-3 py-2.5 rounded-lg bg-white/15 border border-white/20 text-white placeholder-white/60 text-sm focus:outline-none focus:ring-2 focus:ring-white/40 resize-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 bg-white text-teal-700 font-semibold px-4 py-3 rounded-lg hover:bg-teal-50 disabled:opacity-60 transition-colors"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</>
          ) : submitted ? (
            <><CheckCircle2 className="w-4 h-4" /> Submitted! WhatsApp opened</>
          ) : (
            <><MessageCircle size={18} /> Submit & Open WhatsApp</>
          )}
        </button>
      </form>
    </div>
  );
}
