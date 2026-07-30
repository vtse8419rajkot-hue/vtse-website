"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, ChevronRight } from "lucide-react";
import { DynamicIcon } from "./helpers";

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

export default function CategoriesSection({ categories }: { categories: MainCategoryData[] }) {
  return (
    <section id="categories" className="py-16 sm:py-24 bg-gradient-to-b from-teal-50/50 to-background scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            Product Categories
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Explore Our Machine Categories
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Two main categories covering everything from commercial cooking
            equipment to industrial food processing machinery.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
          {categories.length === 0 ? (
            <div className="md:col-span-2 text-center py-12">
              <p className="text-slate-400">Categories are loading. If they don't appear, the database may need initialization.</p>
              <a href="/api/setup" target="_blank" className="inline-block mt-3 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700">Initialize Database</a>
            </div>
          ) : (
            categories.map((cat, i) => {
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
              >
                <Link
                  href={`/category/${cat.id}`}
                  className="group block glass-card rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 h-full"
                >
                  {/* Image header */}
                  <div className="relative h-48 overflow-hidden">
                    {cat.image ? (
                      <Image
                        src={cat.image}
                        alt={cat.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    ) : (
                      <div className="w-full h-full bg-teal-gradient flex items-center justify-center">
                        <DynamicIcon name={cat.icon} className="w-16 h-16 text-white/80" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-5">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-9 h-9 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center">
                          <DynamicIcon name={cat.icon} className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-amber-300 text-xs font-semibold uppercase tracking-wide">
                          {cat.productCount}+ Machines
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-white">{cat.name}</h3>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5">
                    <p className="text-slate-600 text-sm leading-relaxed mb-4 line-clamp-2">
                      {cat.description}
                    </p>
                    {/* Subcategories */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {cat.subcategories.slice(0, 5).map((sub) => (
                        <span
                          key={sub.id}
                          className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-md bg-teal-50 text-teal-700 text-[11px] font-medium"
                        >
                          {sub.name}
                        </span>
                      ))}
                      {cat.subcategories.length > 5 && (
                        <span className="px-2.5 py-1 text-[11px] text-slate-400">
                          +{cat.subcategories.length - 5} more
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        {cat.subcategories.length} sub-categories
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 group-hover:gap-2 transition-all">
                        Browse <ArrowRight size={15} />
                      </span>
                    </div>
                  </div>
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
