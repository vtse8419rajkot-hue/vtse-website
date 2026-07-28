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

/** Shared dynamic icon renderer (uses createElement to satisfy static-components rule). */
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

/** Deterministic gradient placeholder for a product/category image. */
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
