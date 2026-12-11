"use client";

import Link from "next/link";
import { ShoppingCart, Eye, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { VTSE } from "@/lib/constants";
import { PlaceholderImage, Stars, getBadgeClass } from "./helpers";
import { createSlug, getProductImageUrl, useProductSlug } from "@/lib/api";

export interface ProductCardData {
  id: string;
  name: string;
  model: string;
  shortDesc?: string;
  capacity?: string;
  power?: string;
  rating?: number;
  stockStatus?: string;
  badge?: string;
  color?: string;
  icon?: string;
  subcategoryName?: string;
  images?: string[];
  imageUrl?: string;
  seoHashtags?: string[];
  homepageOrder?: number;
  [k: string]: any;
}

export default function ProductCard({ p, index = 0 }: { p: ProductCardData; index?: number }) {
  // useProductSlug returns the custom slug (admin-set) if one exists, else auto-generated.
  // This ensures the SAME custom URL shows everywhere (category, search, related, etc.)
  const slug = useProductSlug(p);
  // Build image URL — try imageUrl field, then images[0], then construct from ID
  const imgUrl = p.imageUrl
    ? `https://vtse-api.vtse-rjt.workers.dev${p.imageUrl}`
    : (Array.isArray(p.images) && p.images.length > 0 && p.images[0]
      ? p.images[0]
      : (p.id ? `https://vtse-api.vtse-rjt.workers.dev/api/products/${p.id}/image` : null));

  const onAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const waMsg = `Hello VTSE, I'm interested in *${encodeURIComponent(p.name)}* (${encodeURIComponent(p.model || "")}). Please share details and quotation.`;
    window.open(`${VTSE.whatsapp}?text=${waMsg}`, "_blank", "noopener,noreferrer");
  };

  return (
    <motion.div
      initial={{ opacity: 1, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.3) }}
      className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
    >
      <Link href={`/product/${slug}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        <div className="w-full h-full transition-transform duration-500 group-hover:scale-105">
          {imgUrl ? (
            <img src={imgUrl} alt={p.name} loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <PlaceholderImage color={p.color || "teal"} model={p.model} name={p.name} icon={p.icon} />
          )}
        </div>
        {p.badge && p.badge !== "None" && (
          <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide shadow-md ${getBadgeClass(p.badge)}`}>
            {p.badge}
          </span>
        )}
        {p.homepageOrder && p.homepageOrder > 0 && (
          <span className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-[#0d6b6b] to-[#0F2B23] text-white text-sm font-bold shadow-lg ring-2 ring-white z-10">
            {p.homepageOrder}
          </span>
        )}
        {p.stockStatus === "In Stock" && (
          <span className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-green-600/90 text-white text-[10px] font-medium backdrop-blur">
            <CheckCircle2 size={10} /> In Stock
          </span>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <Stars rating={Number(p.rating) || 4.5} />
          <span className="text-xs font-medium text-teal-700">{(Number(p.rating) || 4.5).toFixed(1)}</span>
        </div>
        <Link href={`/product/${slug}`}>
          <h3 className="font-semibold text-slate-800 text-sm leading-snug line-clamp-2 group-hover:text-teal-700 transition-colors min-h-[2.5rem]">
            {p.name}
          </h3>
        </Link>
        <p className="text-[11px] text-slate-500 font-mono mt-0.5">{p.model}</p>
        {p.subcategoryName && <p className="text-[11px] text-slate-400 mt-1">{p.subcategoryName}</p>}

        <div className="grid grid-cols-2 gap-1.5 mt-3 text-[11px]">
          <div className="bg-slate-50 rounded-md px-2 py-1.5">
            <span className="block text-slate-400 text-[9px] uppercase">Capacity</span>
            <span className="font-medium text-slate-700 truncate">{p.capacity || "—"}</span>
          </div>
          <div className="bg-slate-50 rounded-md px-2 py-1.5">
            <span className="block text-slate-400 text-[9px] uppercase">Power</span>
            <span className="font-medium text-slate-700 truncate">{p.power || "—"}</span>
          </div>
        </div>

        <div className="flex gap-2 mt-4 pt-1">
          <Link
            href={`/product/${slug}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2.5 rounded-lg border border-teal-600 text-teal-700 hover:bg-teal-50 transition-colors"
          >
            <Eye size={14} /> View
          </Link>
          <button
            onClick={onAdd}
            className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2.5 rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors"
          >
            <ShoppingCart size={14} /> Add
          </button>
        </div>

        {Array.isArray(p.seoHashtags) && p.seoHashtags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-slate-100">
            {p.seoHashtags.slice(0, 5).map((tag: string, i: number) => (
              <span key={i} className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {tag.startsWith("#") ? tag : `#${tag}`}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
