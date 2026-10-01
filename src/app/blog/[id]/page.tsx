import Link from "next/link";

import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { getSocialLinks, getFooterContacts } from "@/lib/data";
import { ArrowLeft, CheckCircle2, Package, Wrench, Cpu } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await db.blog.findUnique({ where: { id } });
  if (!b) return { title: "Post Not Found" };
  return { title: b.title, description: b.excerpt };
}

export default async function BlogDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const blog = await db.blog.findUnique({ where: { id } });
  if (!blog) notFound();

  const [socials, footerContacts] = await Promise.all([getSocialLinks(), getFooterContacts()]);
  const images: string[] = Array.isArray(blog.images) ? blog.images.filter(Boolean) : [];
  const specs: [string, string][] = Array.isArray(blog.specs) ? blog.specs.filter((s: any) => Array.isArray(s) && s[0] && s[1]) : [];
  const features: string[] = Array.isArray(blog.features) ? blog.features.filter(Boolean) : [];

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <article className="pt-28 pb-16 flex-1">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <Link href="/blog" className="inline-flex items-center gap-1 text-sm text-teal-700 hover:underline mb-6">
            <ArrowLeft size={14} /> Back to blog
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {blog.tags && blog.tags.map((t: string) => (
              <span key={t} className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-medium uppercase">{t}</span>
            ))}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">{blog.title}</h1>
          {blog.subtitle && <p className="text-lg text-slate-500 mb-4">{blog.subtitle}</p>}
          <p className="text-sm text-slate-400 mb-8">By {blog.author} • {blog.viewCount} views</p>

          {/* Hero image (first image if available) */}
          {images.length > 0 && (
            <div className="mb-8 rounded-2xl overflow-hidden border border-border bg-slate-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[0]} alt={blog.title} className="w-full h-64 sm:h-96 object-cover" />
            </div>
          )}

          <div className="prose prose-slate max-w-none">
            <p className="text-slate-600 leading-relaxed text-lg mb-6">{blog.excerpt}</p>
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">{blog.content}</div>
          </div>

          {/* Additional image gallery */}
          {images.length > 1 && (
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.slice(1).map((img: string, i: number) => (
                <div key={i} className="rounded-xl overflow-hidden border border-border bg-slate-50 aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt={`${blog.title} — image ${i + 2}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}

          {/* Key Highlights */}
          {features.length > 0 && (
            <div className="mt-8 p-6 rounded-2xl bg-teal-50/50 border border-teal-100">
              <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-teal-600" /> Key Highlights
              </h3>
              <ul className="space-y-2">
                {features.map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Technical Specifications */}
          {specs.length > 0 && (
            <div className="mt-6 p-6 rounded-2xl bg-slate-50 border border-slate-200">
              <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Wrench className="w-5 h-5 text-slate-600" /> Technical Specifications
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                {specs.map((s: any, i: number) => (
                  <div key={i} className="flex justify-between gap-2 py-1 border-b border-slate-200 last:border-0">
                    <dt className="text-sm text-slate-500">{s[0]}</dt>
                    <dd className="text-sm font-medium text-slate-800 text-right">{s[1]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Machine info card */}
          {(blog.machineName || blog.machineModel) && (
            <div className="mt-6 p-6 rounded-2xl bg-emerald-50/50 border border-emerald-100">
              <h3 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-600" /> About This Machine
              </h3>
              {blog.machineName && <p className="text-sm text-slate-700"><span className="text-slate-500">Machine:</span> <span className="font-medium">{blog.machineName}</span></p>}
              {blog.machineModel && <p className="text-sm text-slate-700"><span className="text-slate-500">Model:</span> <span className="font-mono font-medium">{blog.machineModel}</span></p>}
              <Link href="/products" className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700">
                <Cpu size={12} /> View All Machines
              </Link>
            </div>
          )}
        </div>
      </article>

      {/* Article structured data (JSON-LD) for Google rich results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: blog.title,
            description: blog.excerpt || "",
            author: {
              "@type": "Organization",
              name: blog.author || "VTSE Team",
              url: "https://www.vke-vidhi.com",
            },
            publisher: {
              "@type": "Organization",
              name: "Vishvakarma Techno Steel Equipments",
              logo: {
                "@type": "ImageObject",
                url: "https://www.vke-vidhi.com/vtse-logo-opt.png",
              },
            },
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `https://www.vke-vidhi.com/blog/${blog.id}`,
            },
            image:
              Array.isArray(blog.images) && blog.images.length > 0
                ? blog.images[0]
                : "https://www.vke-vidhi.com/images/hero-bg.jpg",
            keywords: Array.isArray(blog.tags) ? blog.tags.join(", ") : "",
          }),
        }}
      />
      <Footer socials={socials} contacts={footerContacts} />
    </main>
  );
}
export function generateStaticParams() { return [{ id: "__any__" }]; }
