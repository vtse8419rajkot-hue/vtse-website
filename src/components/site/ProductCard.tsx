"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingCart, Eye, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useCart } from "@/lib/store";
import { VTSE } from "@/lib/constants";
import { PlaceholderImage, Stars } from "./helpers";
import { toast } from "sonner";
import CartLeadPopup from "./CartLeadPopup";

export interface ProductCardData {
  id: string;
  name: string;
  model: string;
  shortDesc: string;
  capacity: string;
  power: string;
  rating: number;
  stockStatus: string;
  badge: string;
  color: string;
  icon: string;
  subcategoryName?: string;
  images?: string[];
}

export default function ProductCard({ p, index = 0 }: { p: ProductCardData; index?: number }) {
  const addItem = useCart((s) => s.addItem);
  const [leadPopup, setLeadPopup] = useState(false);

  const onAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Check if customer already entered number (localStorage)
    const savedNumber = typeof window !== "undefined" ? localStorage.getItem("vtse_customer_mobile") : null;
    if (savedNumber) {
      // Number already saved — directly add to cart + send lead
      sendLead(savedNumber, localStorage.getItem("vtse_customer_name") || "");
      addItem({
        id: p.id,
        name: p.name,
        model: p.model,
        capacity: p.capacity,
      });
      toast.success(`${p.name} added to cart`, { description: p.model });
    } else {
      // First time — show popup
      setLeadPopup(true);
    }
  };

  const sendLead = async (mobile: string, name: string) => {
    try {
      await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || "Cart Lead",
          mobile,
          message: `Interested in: ${p.name} (${p.model})`,
        }),
      });
      const waMsg = `*New Cart Lead - VTSE*%0A%0A*Product:* ${encodeURIComponent(p.name)} (${encodeURIComponent(p.model)})%0A*Customer:* ${encodeURIComponent(name || "Not provided")}%0A*Mobile:* ${encodeURIComponent(mobile)}%0A%0A_Please call back_`;
      fetch(`${VTSE.whatsapp}?text=${waMsg}`, { mode: "no-cors" }).catch(() => {});
    } catch {}
  };

  const onLeadSuccess = () => {
    // After phone number saved → add to cart
    addItem({
      id: p.id,
      name: p.name,
      model: p.model,
      capacity: p.capacity,
    });
    toast.success(`${p.name} added to cart`, {
      description: p.model,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.3) }}
      className="group glass-card rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
    >
      {/* Image */}
      <Link prefetch href={`/product/${p.name.toLowerCase().replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").trim().slice(0,80)}`} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        <div className="w-full h-full transition-transform duration-500 group-hover:scale-105">
          {p.images && p.images.length > 0 && p.images[0] ? (
             
            <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
          ) : (
            <PlaceholderImage color={p.color} model={p.model} name={p.name} icon={p.icon} />
          )}
        </div>
        {p.badge && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-500 text-white text-[10px] font-bold uppercase tracking-wide shadow-md">
            {p.badge}
          </span>
        )}
        {p.stockStatus === "In Stock" && (
          <span className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-green-600/90 text-white text-[10px] font-medium backdrop-blur">
            <CheckCircle2 size={10} /> In Stock
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <Stars rating={p.rating} />
          <span className="text-xs font-medium text-teal-700">{p.rating.toFixed(1)}</span>
        </div>
        <Link prefetch href={`/product/${p.name.toLowerCase().replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").trim().slice(0,80)}`}>
          <h3 className="font-semibold text-slate-800 text-sm leading-snug line-clamp-2 group-hover:text-teal-700 transition-colors min-h-[2.5rem]">
            {p.name}
          </h3>
        </Link>
        <p className="text-[11px] text-slate-500 font-mono mt-0.5">{p.model}</p>
        {p.subcategoryName && (
          <p className="text-[11px] text-slate-400 mt-1">{p.subcategoryName}</p>
        )}

        {/* Specs */}
        <div className="grid grid-cols-2 gap-1.5 mt-3 text-[11px]">
          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-md px-2 py-1.5">
            <span className="block text-slate-400 text-[9px] uppercase">Capacity</span>
            <span className="font-medium text-slate-700 truncate">{p.capacity}</span>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-md px-2 py-1.5">
            <span className="block text-slate-400 text-[9px] uppercase">Power</span>
            <span className="font-medium text-slate-700 truncate">{p.power}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-4 pt-1">
          <Link
            href={`/product/${p.name.toLowerCase().replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").trim().slice(0,80)}`}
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
      </div>

      {/* Cart Lead Popup — asks for phone number before adding to cart */}
      <CartLeadPopup
        open={leadPopup}
        productName={p.name}
        productModel={p.model}
        onClose={() => setLeadPopup(false)}
        onSuccess={onLeadSuccess}
      />
    </motion.div>
  );
}
