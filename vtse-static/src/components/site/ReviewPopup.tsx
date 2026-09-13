"use client";
import { useState, useEffect } from "react";
import { Star, X, ExternalLink, MessageSquare } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://vtse-api.vtse-rjt.workers.dev";
const GOOGLE_REVIEW_URL = "https://www.google.com/search?q=Vishvakarma+Techno+Steel+Equipments+Rajkot"; // Replace with actual Google review link

export default function ReviewPopup() {
  const [show, setShow] = useState(false);
  const [step, setStep] = useState<"rating" | "feedback" | "submitted">("rating");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showGoogleBtn, setShowGoogleBtn] = useState(false);

  useEffect(() => {
    // Show popup after 15 seconds
    const dismissed = sessionStorage.getItem("vtse_review_dismissed");
    if (dismissed) return;
    const timer = setTimeout(() => setShow(true), 15000);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setShow(false);
    sessionStorage.setItem("vtse_review_dismissed", "1");
  };

  const handleSubmitRating = () => {
    if (rating < 1) return;
    if (rating <= 3) {
      // Low rating — show feedback form
      setStep("feedback");
    } else {
      // High rating (4-5) — redirect directly to reviews page with rating pre-filled
      handleClose();
      window.location.href = `/reviews?rating=${rating}`;
    }
  };

  const handleSubmitFeedback = async () => {
    if (!name.trim() || !reviewText.trim()) return;
    setSubmitting(true);
    try {
      await fetch(`${API_URL}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          company,
          rating,
          reviewText,
          source: "popup",
        }),
      });
      setStep("submitted");
    } catch {
      setStep("submitted");
    } finally {
      setSubmitting(false);
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-700 to-teal-900 p-5 text-white relative">
          <button onClick={handleClose} className="absolute top-3 right-3 text-white/70 hover:text-white">
            <X size={20} />
          </button>
          <h2 className="text-lg font-bold">How was your experience?</h2>
          <p className="text-teal-100 text-xs mt-1">Your feedback helps us improve</p>
        </div>

        {/* Content */}
        <div className="p-6">
          {step === "rating" && (
            <div className="text-center">
              <p className="text-sm text-slate-600 mb-4">Please rate VTSE</p>
              <div className="flex justify-center gap-2 mb-6">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="transition-transform hover:scale-110"
                  >
                    <Star
                      size={36}
                      className={(hoverRating || rating) >= star ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                    />
                  </button>
                ))}
              </div>
              <button
                onClick={handleSubmitRating}
                disabled={rating === 0}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 disabled:opacity-50 transition-colors"
              >
                Submit Rating
              </button>
            </div>
          )}

          {step === "feedback" && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="flex justify-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} size={20} className={rating >= s ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
                  ))}
                </div>
                <p className="text-sm text-slate-600">Tell us how we can improve</p>
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name *"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company Name (optional)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Your feedback *"
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 resize-none"
              />
              <button
                onClick={handleSubmitFeedback}
                disabled={submitting || !name.trim() || !reviewText.trim()}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {submitting ? "Submitting..." : <><MessageSquare size={16} /> Submit Feedback</>}
              </button>
            </div>
          )}

          {step === "submitted" && (
            <div className="text-center py-4">
              {showGoogleBtn ? (
                <>
                  <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-green-100 flex items-center justify-center">
                    <Star className="w-8 h-8 fill-green-600 text-green-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Thank you!</h3>
                  <p className="text-sm text-slate-500 mb-5">Would you like to share your review on Google?</p>
                  <div className="space-y-2">
                    <a
                      href={GOOGLE_REVIEW_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 transition-colors"
                    >
                      <ExternalLink size={16} /> Give Review on Google
                    </a>
                    <button
                      onClick={handleClose}
                      className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-700 font-medium py-3 rounded-xl hover:bg-slate-200 transition-colors"
                    >
                      <MessageSquare size={16} /> Review on Our Website
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-teal-100 flex items-center justify-center">
                    <MessageSquare className="w-8 h-8 text-teal-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">Thank you for your feedback!</h3>
                  <p className="text-sm text-slate-500 mb-5">We appreciate your input and will use it to improve.</p>
                  <button
                    onClick={handleClose}
                    className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 transition-colors"
                  >
                    Close
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
