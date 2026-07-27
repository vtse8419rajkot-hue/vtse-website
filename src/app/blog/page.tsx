import Link from "next/link";
import { getBlogs } from "@/lib/data";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { getSocialLinks, getFooterContacts } from "@/lib/data";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "Blog - Buying Guides & Insights", description: "VTSE blog - buying guides and insights for commercial kitchen equipment and food processing machinery." };

export default async function BlogPage() {
  const [blogs, socials, footerContacts] = await Promise.all([
    getBlogs(),
    getSocialLinks(),
    getFooterContacts(),
  ]);

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <section className="pt-28 pb-12 bg-gradient-to-br from-teal-50 to-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-100 text-teal-700 text-xs font-semibold uppercase mb-3">Blog</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">Insights & Buying Guides</h1>
          <p className="text-slate-500">Expert advice on choosing and maintaining commercial kitchen equipment.</p>
        </div>
      </section>
      <section className="py-12 flex-1">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          {blogs.length === 0 && <p className="text-center text-slate-400 py-12">No blog posts yet.</p>}
          {blogs.map((b) => (
            <Link key={b.id} href={`/blog/${b.id}`} className="group block p-6 rounded-2xl bg-card border border-border hover:shadow-lg hover:border-teal-500/40 transition-all">
              <div className="flex items-center gap-2 mb-2">
                {b.tags && b.tags.slice(0, 3).map((t: string) => (
                  <span key={t} className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-medium uppercase">{t}</span>
                ))}
              </div>
              <h2 className="text-xl font-bold text-slate-900 group-hover:text-teal-700 mb-1">{b.title}</h2>
              {b.subtitle && <p className="text-sm text-slate-500 mb-3">{b.subtitle}</p>}
              <p className="text-slate-600 text-sm line-clamp-3 mb-3">{b.excerpt}</p>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{b.author}</span>
                <span className="text-teal-700 font-semibold group-hover:underline flex items-center gap-1">Read more <ArrowRight size={12} /></span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <Footer socials={socials} contacts={footerContacts} />
    </main>
  );
}
