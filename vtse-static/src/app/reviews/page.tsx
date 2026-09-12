"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI } from "@/lib/api";
import { Stars } from "@/components/site/helpers";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAPI<any[]>("/api/reviews").then((data) => {
      setReviews(data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <main className="min-h-screen bg-[#F5F7FA]"><Navbar /><div className="pt-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div></main>;

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-5xl mx-auto px-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-teal-700 mb-4"><ArrowLeft size={14} /> Back to Home</Link>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">All Customer Reviews</h1>
        <p className="text-slate-500 mb-8">{reviews.length} reviews from businesses that trust VTSE equipment.</p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reviews.map((r, i) => {
            const rating = r.displayRating || r.rating || 4.5;
            return (
              <div key={r.id || i} className="p-6 rounded-2xl bg-white border border-slate-200 relative">
                <Stars rating={Number(rating)} size={16} />
                <p className="text-slate-600 text-sm leading-relaxed my-4">"{r.reviewText}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white font-bold">{r.customerName?.charAt(0) || "V"}</div>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{r.customerName}</div>
                    <div className="text-xs text-slate-500">{r.companyName}{r.city ? ` • ${r.city}` : ""}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
