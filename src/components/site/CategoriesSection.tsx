"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { DynamicIcon } from "./helpers";
import { CATEGORY_COLORS } from "@/lib/constants";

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

export default function CategoriesSection({ categories, content = {} as any }: { categories: MainCategoryData[]; content?: any }) {
  return (
    <section id="categories" className="py-16 sm:py-24 bg-gradient-to-b from-teal-50/30 to-background scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            Product Categories
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.categoriesTitle ? (
              <>
                {content.categoriesTitle.split(" ").slice(0, -2).join(" ")} <span className="text-teal-600">{content.categoriesTitle.split(" ").slice(-2).join(" ")}</span>
              </>
            ) : (
              <>Explore Our <span className="text-teal-600">Equipment</span> Range</>
            )}
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            {content.categoriesSubtitle || "Two main categories covering everything from commercial cooking equipment to industrial food processing machinery. Click to view sub-categories."}
          </p>
        </div>

        {/* Category cards */}
        <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
          {categories.length === 0 ? (
            <div className="md:col-span-2 text-center py-16">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-teal-50 flex items-center justify-center">
                <ArrowRight className="w-8 h-8 text-teal-400" />
              </div>
              <p className="text-slate-500 mb-1 font-medium">No categories found</p>
              <p className="text-slate-400 text-sm mb-4">The database needs to be initialized first.</p>
              <a
                href="/api/setup"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-5 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
              >
                Initialize Database Now
              </a>
            </div>
          ) : (
            categories.map((cat, i) => {
              const colors = CATEGORY_COLORS[cat.color] || CATEGORY_COLORS.teal;
              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: i * 0.15 }}
                >
                  <Link
                    prefetch
                    href={`/category/${cat.id}`}
                    className="group block bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-100 p-6 sm:p-8 transition-all duration-300 h-full"
                  >
                    {/* Icon */}
                    <div
                      className="w-14 h-14 rounded-xl flex items-center justify-center mb-5"
                      style={{ background: `linear-gradient(135deg, ${colors.from}, ${colors.to})` }}
                    >
                      <DynamicIcon name={cat.icon} className="w-7 h-7 text-white" />
                    </div>

                    {/* Title */}
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 group-hover:text-teal-700 transition-colors">
                      {cat.name}
                    </h3>

                    {/* Stats badges */}
                    <div className="flex items-center gap-2 mb-4">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                        {cat.subcategories.length} sub-categories
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                        {cat.productCount} machines
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-slate-500 text-sm leading-relaxed mb-5 line-clamp-3">
                      {cat.description}
                    </p>

                    {/* CTA */}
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
