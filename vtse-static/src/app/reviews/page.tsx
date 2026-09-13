"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI } from "@/lib/api";
import { Stars } from "@/components/site/helpers";
import { ArrowLeft, Loader2, Star, MessageSquare, CheckCircle2, Copy, ExternalLink, Check } from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://vtse-api.vtse-rjt.workers.dev";

// Google review link — opens Google search for VTSE where users can find the
// "Write a review" button. Replace with direct place ID link if available:
// https://search.google.com/local/writereview?placeid=YOUR_PLACE_ID
const GOOGLE_REVIEW_URL = "https://www.google.com/search?q=Vishvakarma+Techno+Steel+Equipments+Rajkot";

function ReviewsPageInner() {
  const searchParams = useSearchParams();

  const initialRating = (() => {
    const r = Number(searchParams.get("rating"));
    return r >= 1 && r <= 5 ? r : 5;
  })();

  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Review form state (Feature 3)
  const [rating, setRating] = useState(initialRating);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastReview, setLastReview] = useState({ name: "", company: "", rating: 5, reviewText: "" });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchAPI<any[]>("/api/reviews")
      .then((data) => {
        setReviews(data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !reviewText.trim()) return;
    setSubmitting(true);
    try {
      // 1. Save review to website DB
      await fetch(`${API_BASE}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          company,
          rating,
          reviewText,
          source: "reviews-page",
        }),
      });

      // 2. Copy review text to clipboard so user can paste on Google
      const reviewTextToCopy = `${reviewText}\n\n— ${name}${company ? `, ${company}` : ""}`;
      try {
        await navigator.clipboard.writeText(reviewTextToCopy);
      } catch {}

      // 3. Save for "Thank you" display
      setLastReview({ name, company, rating, reviewText });
      setSubmitted(true);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
      setName("");
      setCompany("");
      setReviewText("");

      // 4. For 4-5 star ratings — auto-redirect to Google review page after 2 seconds
      if (rating >= 4) {
        setTimeout(() => {
          window.open(GOOGLE_REVIEW_URL, "_blank", "noopener,noreferrer");
        }, 2000);
      }

      // Refresh reviews list
      fetchAPI<any[]>("/api/reviews")
        .then((data) => setReviews(data || []))
        .catch(() => {});
    } catch {
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const copyReview = () => {
    const text = `${lastReview.reviewText}\n\n— ${lastReview.name}${lastReview.company ? `, ${lastReview.company}` : ""}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  if (loading)
    return (
      <main className="min-h-screen bg-[#F5F7FA]">
        <Navbar />
        <div className="pt-24 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
        </div>
      </main>
    );

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-5xl mx-auto px-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-teal-700 mb-4">
          <ArrowLeft size={14} /> Back to Home
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Customer Reviews</h1>
        <p className="text-slate-500 mb-8">
          {reviews.length} reviews from businesses that trust VTSE equipment.
        </p>

        {/* Review submission form — rating pre-filled from URL query (Feature 3) */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-10">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-bold text-slate-900">Write a Review</h2>
          </div>

          {submitted ? (
            <div className="text-center py-8">
              <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Thank you for your review!</h3>
              <p className="text-sm text-slate-500 mb-4">
                Your review has been submitted and will appear here once approved.
              </p>

              {/* Show the submitted review for easy copy */}
              {lastReview.reviewText && (
                <div className="bg-slate-50 rounded-xl p-4 mb-5 text-left max-w-lg mx-auto">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} size={16} className={lastReview.rating >= s ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
                      ))}
                    </div>
                    <button
                      onClick={copyReview}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
                    >
                      {copied ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy</>}
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 mb-2 italic">"{lastReview.reviewText}"</p>
                  <p className="text-xs text-slate-400">— {lastReview.name}{lastReview.company ? `, ${lastReview.company}` : ""}</p>
                </div>
              )}

              {/* Auto-redirect notice for 4-5 star ratings */}
              {lastReview.rating >= 4 ? (
                <div className="bg-blue-50 rounded-xl p-4 mb-4 max-w-lg mx-auto">
                  <p className="text-sm font-semibold text-slate-800 mb-1">
                    ⭐ Opening Google Review page...
                  </p>
                  <p className="text-xs text-slate-500 mb-3">
                    Your review has been copied to clipboard. When Google opens, simply paste it (Ctrl+V) and submit!
                  </p>
                  <a
                    href={GOOGLE_REVIEW_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors text-sm"
                  >
                    <ExternalLink size={16} /> Open Google Review Now
                  </a>
                </div>
              ) : (
                <p className="text-xs text-slate-400 mb-4 max-w-md mx-auto">
                  Thank you for your feedback. We'll review your comments and improve.
                </p>
              )}

              <button
                onClick={() => setSubmitted(false)}
                className="inline-flex items-center gap-2 bg-teal-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-teal-700 transition-colors"
              >
                Write Another Review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Star rating — pre-filled */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">Your Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="transition-transform hover:scale-110"
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    >
                      <Star
                        size={32}
                        className={
                          (hoverRating || rating) >= star
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300"
                        }
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-medium text-slate-600 self-center">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    required
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Company (optional)</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company Name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Your Review *</label>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Tell us about your experience with VTSE equipment..."
                  rows={4}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !name.trim() || !reviewText.trim()}
                className="inline-flex items-center gap-2 bg-teal-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    <MessageSquare size={16} /> Submit Review
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        {/* Existing reviews */}
        <h2 className="text-xl font-bold text-slate-900 mb-4">What Our Customers Say</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reviews.map((r, i) => {
            const rRating = r.displayRating || r.rating || 4.5;
            return (
              <div key={r.id || i} className="p-6 rounded-2xl bg-white border border-slate-200 relative">
                <Stars rating={Number(rRating)} size={16} />
                <p className="text-slate-600 text-sm leading-relaxed my-4">"{r.reviewText}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white font-bold">
                    {r.customerName?.charAt(0) || "V"}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{r.customerName}</div>
                    <div className="text-xs text-slate-500">
                      {r.companyName}
                      {r.city ? ` • ${r.city}` : ""}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {reviews.length === 0 && (
            <p className="col-span-full text-center py-12 text-slate-400">
              No reviews yet. Be the first to share your experience!
            </p>
          )}
        </div>
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}

export default function ReviewsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F5F7FA]">
          <Navbar />
          <div className="pt-24 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          </div>
        </main>
      }
    >
      <ReviewsPageInner />
    </Suspense>
  );
}
