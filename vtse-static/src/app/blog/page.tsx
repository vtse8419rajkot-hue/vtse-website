"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI } from "@/lib/api";
import { ArrowRight, Loader2 } from "lucide-react";

export default function BlogPage() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAPI<any[]>("/api/blogs").then((data) => {
      setBlogs(data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-6xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Insights & Buying Guides</h1>
        <p className="text-slate-500 mb-8">Expert articles on commercial kitchen equipment and food processing machinery.</p>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
        ) : blogs.length === 0 ? (
          <p className="text-center text-slate-400 py-12">No blog posts yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogs.map((b) => (
              <Link key={b.id} href={`/blog/${b.id}`} className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300">
                <div className="aspect-video bg-slate-100 overflow-hidden">
                  {Array.isArray(b.images) && b.images[0] ? (
                    <img src={b.images[0]} alt={b.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300"><ArrowRight size={32} /></div>
                  )}
                </div>
                <div className="p-4">
                  <h2 className="font-bold text-slate-900 text-sm line-clamp-2 group-hover:text-teal-700">{b.title}</h2>
                  {b.excerpt && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{b.excerpt}</p>}
                  <p className="text-[10px] text-slate-400 mt-2">{b.author || "VTSE Team"}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
