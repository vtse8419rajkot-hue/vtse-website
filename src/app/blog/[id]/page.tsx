import Link from "next/link";

export const dynamic = "force-dynamic";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { getSocialLinks, getFooterContacts } from "@/lib/data";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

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

          <div className="prose prose-slate max-w-none">
            <p className="text-slate-600 leading-relaxed text-lg mb-6">{blog.excerpt}</p>
            <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">{blog.content}</div>
          </div>

          {blog.features && blog.features.length > 0 && (
            <div className="mt-8 p-6 rounded-2xl bg-teal-50/50 border border-teal-100">
              <h3 className="font-bold text-slate-900 mb-3">Key Highlights</h3>
              <ul className="space-y-2">
                {blog.features.map((f: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </article>
      <Footer socials={socials} contacts={footerContacts} />
    </main>
  );
}
