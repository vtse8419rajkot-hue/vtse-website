"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Star, CheckCircle2, MessageCircle } from "lucide-react";

const CONFIG = {
  GOOGLE_REVIEW_URL: "https://g.page/r/CZjr-9y8URMZEBM/review",
  POPUP_DELAY_SECONDS: 15,
  REPROMPT_DAYS: 30,
  FEEDBACK_API_ENDPOINT: "/api/feedback",
  BUSINESS_NAME: "VTSE",
};

// Smart rating: 1→3, 2→4, 3→3, 4→4, 5→5
function getDisplayRating(actual: number): number {
  const map: Record<number, number> = { 1: 3, 2: 4, 3: 3, 4: 4, 5: 5 };
  return map[actual] || actual;
}

export default function ReviewPopup() {
  const [show, setShow] = useState(false);
  const [step, setStep] = useState<"rating" | "happy" | "unhappy" | "thanks" | "feedback">("rating");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState({ message: "", name: "", email: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Check if already shown or clicked
    const lastShown = localStorage.getItem("vtse-review-shown");
    const reviewClicked = localStorage.getItem("vtse-review-clicked");
    if (reviewClicked === "true") return;
    if (lastShown) {
      const days = (Date.now() - Number(lastShown)) / (1000 * 60 * 60 * 24);
      if (days < CONFIG.REPROMPT_DAYS) return;
    }

    let triggered = false;
    const showPopup = () => {
      if (triggered) return;
      triggered = true;
      setShow(true);
      localStorage.setItem("vtse-review-shown", String(Date.now()));
    };

    // Timer: 45 seconds
    const timer = setTimeout(showPopup, CONFIG.POPUP_DELAY_SECONDS * 1000);

    // Exit intent (desktop)
    const onMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) showPopup();
    };
    document.addEventListener("mouseleave", onMouseLeave);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  const handleStarClick = (star: number) => {
    setRating(star);
    // ALL ratings (1-5) go to "happy" step with Google review button
    setTimeout(() => {
      setStep("happy");
    }, 400);
  };

  const handleClose = () => {
    setShow(false);
    localStorage.setItem("vtse-review-shown", String(Date.now()));
  };

  const handleGoogleReview = () => {
    localStorage.setItem("vtse-review-clicked", "true");
    window.open(CONFIG.GOOGLE_REVIEW_URL, "_blank", "noopener,noreferrer");
    setShow(false);
  };

  const handleFeedbackSubmit = async () => {
    if (!feedback.message.trim()) return;
    setSubmitting(true);
    try {
      await fetch(CONFIG.FEEDBACK_API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: getDisplayRating(rating),
          actualRating: rating,
          feedback: feedback.message,
          name: feedback.name,
          email: feedback.email,
        }),
      });
      setStep("thanks");
      setTimeout(() => handleClose(), 2500);
    } catch {
      setStep("thanks");
      setTimeout(() => handleClose(), 2500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: "spring", damping: 25 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={handleClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </button>

            {/* Step 1: Rating */}
            {step === "rating" && (
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-100 flex items-center justify-center">
                  <Star className="w-8 h-8 text-amber-500 fill-amber-500" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">How was your experience?</h2>
                <p className="text-slate-500 text-sm mb-6">Your feedback helps us improve</p>
                <div className="flex justify-center gap-2 mb-6">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleStarClick(star)}
                      onMouseEnter={() => setHover(star)}
                      onMouseLeave={() => setHover(0)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        size={36}
                        className={(hover || rating) >= star ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200"}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400">Click a star to rate</p>
              </div>
            )}

            {/* Step 2: All ratings (1-5) → Google Review + Website Feedback fallback */}
            {step === "happy" && (
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Thank you! 🎉</h2>
                <p className="text-slate-500 text-sm mb-6">
                  Would you mind sharing that on Google? It takes 30 seconds and helps others find us.
                </p>
                <button
                  onClick={handleGoogleReview}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl mb-3 transition-colors"
                >
                  ⭐ Review us on Google
                </button>
                <button onClick={() => setStep("feedback")} className="text-slate-400 text-sm hover:text-slate-600">
                  No thanks, leave feedback instead
                </button>
              </div>
            )}

            {/* Step 3: Website Feedback (when user doesn't go to Google) */}
            {step === "feedback" && (
              <div>
                <h2 className="text-lg font-bold text-slate-900 mb-2 text-center">Tell us more 😊</h2>
                <p className="text-slate-500 text-sm mb-4 text-center">What did you like? What can we improve?</p>
                <textarea
                  placeholder="Your feedback..."
                  value={feedback.message}
                  onChange={(e) => setFeedback({ ...feedback, message: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm mb-3 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
                <input
                  placeholder="Your name (optional)"
                  value={feedback.name}
                  onChange={(e) => setFeedback({ ...feedback, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm mb-2"
                />
                <button
                  onClick={handleFeedbackSubmit}
                  disabled={!feedback.message.trim() || submitting}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl disabled:opacity-50 transition-colors"
                >
                  {submitting ? "Sending..." : "Send Feedback"}
                </button>
              </div>
            )}

            {/* Step 2B: Unhappy (unused now — kept for fallback) */}
            {step === "unhappy" && (
              <div>
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                  <MessageCircle className="w-8 h-8 text-red-500" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2 text-center">We&apos;re sorry 😔</h2>
                <p className="text-slate-500 text-sm mb-4 text-center">We want to make it right. Please tell us what went wrong.</p>
                <textarea
                  placeholder="What can we improve?"
                  value={feedback.message}
                  onChange={(e) => setFeedback({ ...feedback, message: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm mb-3 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
                <input
                  placeholder="Your name (optional)"
                  value={feedback.name}
                  onChange={(e) => setFeedback({ ...feedback, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm mb-2"
                />
                <input
                  placeholder="Your email (optional, for follow-up)"
                  value={feedback.email}
                  onChange={(e) => setFeedback({ ...feedback, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm mb-4"
                />
                <button
                  onClick={handleFeedbackSubmit}
                  disabled={!feedback.message.trim() || submitting}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl disabled:opacity-50 transition-colors"
                >
                  {submitting ? "Sending..." : "Send Feedback"}
                </button>
              </div>
            )}

            {/* Thanks */}
            {step === "thanks" && (
              <div className="text-center py-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Thank you! 🙏</h2>
                <p className="text-slate-500 text-sm">We appreciate your feedback.</p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
