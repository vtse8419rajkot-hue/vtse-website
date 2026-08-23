"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { HelpCircle } from "lucide-react";

export default function FaqSection({ faqs, content = {} as any }: { faqs: any[]; content?: any }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="py-16 sm:py-24 bg-gradient-to-b from-background to-teal-50/30 scroll-mt-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            FAQ
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.faqTitle || "Frequently Asked Questions"}
          </h2>
          <p className="text-slate-500">
            {content.faqSubtitle || "Everything you need to know about VTSE machines and services."}
          </p>
        </div>
        <div className="space-y-3">
          {(faqs || []).map((f, i) => {
            const isOpen = openIdx === i;
            return (
              <div
                key={f.id || i}
                className="bg-white border border-slate-200 rounded-xl px-5 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  className="w-full flex items-start justify-between gap-3 text-left font-semibold text-slate-800 py-5"
                  aria-expanded={isOpen}
                >
                  <span className="flex items-start gap-2.5">
                    <HelpCircle className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                    {f.question}
                  </span>
                  <ChevronDown className={`w-5 h-5 text-teal-600 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="text-slate-600 leading-relaxed pb-5 pl-7">{f.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
