"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { DynamicIcon } from "./helpers";
import { CATEGORY_COLORS } from "@/lib/constants";

// Per-category image fetcher hook (called inside the CategoryCard component)
// Uses the site-image API; detects custom image via r.url; cache-busts on change.
function useCategoryImageUrl(catId: string, fallback: string): string {
  const [img, setImg] = useState<string>(fallback);
  useEffect(() => {
    fetch(`/api/site-image/category-${catId}`, { method: "GET", redirect: "follow" })
      .then((r) => {
        if (r.ok && (r.headers.get("content-type") || "").includes("image")) {
          if (r.url.includes("/api/site-image/")) {
            setImg(`/api/site-image/category-${catId}?t=${Date.now()}`);
          } else {
            setImg(fallback);
          }
        }
      })
      .catch(() => setImg(fallback));
  }, [catId, fallback]);
  return img;
}

export interface MainCategoryData {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  image: string;
  subcategories: { id: string; name: string }[];
  productCount: number;
}

// Category image with live fetch from site-image API (supports admin uploads)
function CategoryImage({ cat }: { cat: MainCategoryData }) {
  const img = useCategoryImageUrl(cat.id, cat.image);
  return (
    <div className="w-full h-40 mb-5 rounded-xl overflow-hidden bg-slate-100 relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt={cat.name} className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
    </div>
  );
}

export default function CategoriesSection({
  categories,
  content = {} as any,
}: {
  categories: MainCategoryData[];
  content?: any;
}) {
  return (
    <section id="categories" className="py-16 sm:py-24 bg-gradient-to-b from-teal-50/30 to-background scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            Product Categories
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.categoriesTitle ? (
              <>
                {content.categoriesTitle.split(" ").slice(0, -2).join(" ")}{" "}
                <span className="text-teal-600">
                  {content.categoriesTitle.split(" ").slice(-2).join(" ")}
                </span>
              </>
            ) : (
              <>
                Explore Our <span className="text-teal-600">Equipment</span> Range
              </>
            )}
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            {content.categoriesSubtitle || "Two main categories covering everything from commercial cooking equipment to industrial food processing machinery."}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
          {categories.length === 0 ? (
            <div className="md:col-span-2 text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-teal-50 flex items-center justify-center">
                <ArrowRight className="w-8 h-8 text-teal-400" />
              </div>
              <p className="text-slate-500 mb-1 font-medium">Loading categories...</p>
              <p className="text-slate-400 text-sm">If this persists, the API may be unreachable.</p>
            </div>
          ) : (
            categories.map((cat, i) => {
              const colors = CATEGORY_COLORS[cat.color] || CATEGORY_COLORS.teal;
              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 1, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: i * 0.15 }}
                >
                  <Link
                    href={`/category/${cat.id}/`}
                    className="group block bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-100 p-6 sm:p-8 transition-all duration-300 h-full"
                  >
                    {cat.image ? (
                      <CategoryImage cat={cat} />
                    ) : (
                      <div
                        className="w-14 h-14 rounded-xl flex items-center justify-center mb-5"
                        style={{ background: `linear-gradient(135deg, ${colors.from}, ${colors.to})` }}
                      >
                        <DynamicIcon name={cat.icon} className="w-7 h-7 text-white" />
                      </div>
                    )}

                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 group-hover:text-teal-700 transition-colors">
                      {cat.name}
                    </h3>

                    <div className="flex items-center gap-2 mb-4">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                        {cat.subcategories.length} sub-categories
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                        {cat.productCount} machines
                      </span>
                    </div>

                    <p className="text-slate-500 text-sm leading-relaxed mb-5 line-clamp-3">
                      {cat.description}
                    </p>

                    <span className="inline-flex items-center gap-1.5 text-teal-600 font-semibold text-sm group-hover:gap-2.5 transition-all">
                      View Sub-Categories <ArrowRight size={16} />
                    </span>
                  </Link>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
