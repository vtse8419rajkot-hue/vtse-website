"use client";

import { createElement } from "react";
import {
  Soup, Flame, Eye, Table, Cookie, Carrot, Blend, CupSoda, Snowflake,
  CookingPot, Factory, Wrench, ShieldCheck, Zap, Award, Heart, Leaf,
  TrendingUp, Star, Phone, Mail, MapPin, Clock, MessageCircle, Instagram,
  Youtube, Facebook, Linkedin, ArrowRight, CheckCircle2, Truck, Settings,
  type LucideIcon,
} from "lucide-react";
import { CATEGORY_COLORS } from "@/lib/constants";

const ICON_MAP: Record<string, LucideIcon> = {
  Soup, Flame, Eye, Table, Cookie, Carrot, Blend, CupSoda, Snowflake,
  CookingPot, Factory, Wrench, ShieldCheck, Zap, Award, Heart, Leaf,
  TrendingUp, Star, Phone, Mail, MapPin, Clock, MessageCircle, Instagram,
  Youtube, Facebook, Linkedin, ArrowRight, CheckCircle2, Truck, Settings,
};

export function getIcon(name: string): LucideIcon {
  return ICON_MAP[name] || Wrench;
}

/** Dynamic icon renderer. */
export function DynamicIcon({
  name,
  className,
  size,
  strokeWidth,
}: {
  name: string;
  className?: string;
  size?: number;
  strokeWidth?: number;
}) {
  return createElement(getIcon(name), { className, size, strokeWidth });
}

function IconDisplay({ icon }: { icon?: string }) {
  return (
    <DynamicIcon
      name={icon || "CookingPot"}
      className="w-12 h-12 text-white/90 mb-2 relative z-10"
      strokeWidth={1.5}
    />
  );
}

export function PlaceholderImage({
  color = "teal",
  model,
  name,
  className = "",
  icon,
}: {
  color?: string;
  model?: string;
  name?: string;
  className?: string;
  icon?: string;
}) {
  const c = CATEGORY_COLORS[color] || CATEGORY_COLORS.teal;
  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 30% 20%, rgba(255,255,255,0.4) 0, transparent 40%), radial-gradient(circle at 70% 80%, rgba(255,255,255,0.2) 0, transparent 40%)",
        }}
      />
      <IconDisplay icon={icon} />
      {model && (
        <span className="text-white/95 font-bold text-sm tracking-wider relative z-10 px-2 text-center">
          {model}
        </span>
      )}
      {name && (
        <span className="text-white/70 text-[10px] mt-1 relative z-10 line-clamp-1 px-3 text-center max-w-[90%]">
          {name}
        </span>
      )}
    </div>
  );
}

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={
            i <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-gray-200 text-gray-200"
          }
        />
      ))}
    </div>
  );
}

/**
 * Returns Tailwind classes for a product badge string.
 * Returns "" for "None" / undefined so callers can skip rendering.
 */
export function getBadgeClass(badge?: string): string {
  if (!badge || badge === "None") return "";
  const b = badge.toLowerCase();
  if (b === "upcoming" || b === "up-coming" || b === "up coming") {
    return "bg-gradient-to-r from-purple-600 to-indigo-600 text-white";
  }
  if (b === "new") return "bg-green-600 text-white";
  if (b === "best seller") return "bg-amber-500 text-white";
  if (b === "premium") {
    return "bg-gradient-to-r from-amber-500 to-yellow-500 text-white";
  }
  if (b === "heavy duty") return "bg-slate-800 text-white";
  return "bg-amber-500 text-white";
}

/**
 * Returns the first valid product image URL, or empty string.
 */
export function getProductImageUrl(p: any): string {
  if (!p) return "";
  if (Array.isArray(p.images) && p.images.length > 0 && p.images[0]) {
    return p.images[0];
  }
  if (typeof p.image === "string" && p.image) {
    return p.image;
  }
  return "";
}
