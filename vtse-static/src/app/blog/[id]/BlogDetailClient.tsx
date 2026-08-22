"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI } from "@/lib/api";
import { ArrowLeft, Loader2, Calendar } from "lucide-react";

export default function BlogDetailClient() {
  const pathname = usePathname();
  const blogId = pathname?.split("/").filter(Boolean)[1] || "";
  const [blog, setBlog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!blogId) return;
    fetchAPI<any>(`/api/blogs/${blogId}`).then((data) => {
      setBlog(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [blogId]);

  if (loading) return (
    <main className="min-h-screen bg-[#F5F7FA]"><Navbar />
      <div className="pt-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
    </main>
  );

  if (!blog) return (
    <main className="min-h-screen bg-[#F5F7FA]"><Navbar />
      <div className="pt-24 text-center"><p className="text-slate-400">Blog post not found.</p>
        <Link href="/blog/" className="text-teal-600 hover:underline mt-4 inline-block">← Back to Blog</Link>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <article className="pt-24 pb-16 max-w-3xl mx-auto px-4 sm:px-6">
        <Link href="/blog/" className="inline-flex items-center gap-1 text-sm text-teal-600 hover:underline mb-4">
          <ArrowLeft size={14} /> Back to Blog
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 mb-3">{blog.title}</h1>
        {blog.subtitle && <p className="text-lg text-slate-500 mb-4">{blog.subtitle}</p>}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
          <Calendar size={12} /> {blog.author || "VTSE Team"}
        </div>
        {Array.isArray(blog.images) && blog.images[0] && (
          <img src={blog.images[0]} alt={blog.title} className="w-full rounded-2xl mb-6 shadow-lg" />
        )}
        {blog.excerpt && <p className="text-lg text-slate-600 font-medium mb-4">{blog.excerpt}</p>}
        <div className="prose max-w-none">
          <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{blog.content}</p>
        </div>
        {Array.isArray(blog.tags) && blog.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-slate-200">
            {blog.tags.map((t: string, i: number) => (
              <span key={i} className="text-xs px-2 py-1 rounded-full bg-teal-50 text-teal-700">{t}</span>
            ))}
          </div>
        )}
      </article>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
