"use client";

import { useState, useEffect, useCallback } from "react";
import { X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { PlaceholderImage } from "@/components/site/helpers";

export default function ProductGallery({
  images,
  model,
  name,
  color,
  icon,
  badge,
}: {
  images: string[];
  model: string;
  name: string;
  color: string;
  icon: string;
  badge?: string;
}) {
  const validImages = (images || []).filter(Boolean);
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Guard: if activeIdx is out of bounds (e.g. images changed), clamp it
  const safeIdx = validImages.length === 0 ? 0 : Math.min(activeIdx, validImages.length - 1);
  if (safeIdx !== activeIdx) {
    setActiveIdx(safeIdx);
  }

  // Keyboard navigation in lightbox
  const handleKey = useCallback((e: KeyboardEvent) => {
    if (!lightboxOpen) return;
    if (e.key === "Escape") setLightboxOpen(false);
    if (e.key === "ArrowLeft") setActiveIdx((i) => (i - 1 + validImages.length) % validImages.length);
    if (e.key === "ArrowRight") setActiveIdx((i) => (i + 1) % validImages.length);
  }, [lightboxOpen, validImages.length]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIdx((i) => (i - 1 + validImages.length) % validImages.length);
  };
  const next = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIdx((i) => (i + 1) % validImages.length);
  };

  return (
    <div>
      {/* Main image */}
      <div className="relative aspect-square rounded-2xl overflow-hidden shadow-lg bg-slate-100 group">
        {validImages.length > 0 ? (
           
          <img
            src={validImages[activeIdx]}
            alt={`${name} - image ${activeIdx + 1}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <PlaceholderImage color={color} model={model} name={name} icon={icon} />
        )}

        {/* Badge */}
        {badge && (
          <span className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-amber-500 text-white text-xs font-bold uppercase shadow-md z-10">
            {badge}
          </span>
        )}

        {/* Zoom button (only if real image) */}
        {validImages.length > 0 && (
          <button
            onClick={() => setLightboxOpen(true)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/50 backdrop-blur text-white flex items-center justify-center hover:bg-black/70 transition-colors z-10"
            aria-label="Zoom image"
          >
            <ZoomIn size={18} />
          </button>
        )}

        {/* Nav arrows (if multiple images) */}
        {validImages.length > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur text-white flex items-center justify-center hover:bg-black/60 transition-colors opacity-0 group-hover:opacity-100"
              aria-label="Previous image"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur text-white flex items-center justify-center hover:bg-black/60 transition-colors opacity-0 group-hover:opacity-100"
              aria-label="Next image"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        {/* Image counter */}
        {validImages.length > 1 && (
          <span className="absolute bottom-4 right-4 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur text-white text-xs font-medium z-10">
            {activeIdx + 1} / {validImages.length}
          </span>
        )}
      </div>

      {/* Thumbnails */}
      {validImages.length > 1 && (
        <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
          {validImages.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIdx(idx)}
              className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                activeIdx === idx ? "border-teal-500 ring-2 ring-teal-500/30" : "border-transparent opacity-70 hover:opacity-100"
              }`}
              aria-label={`View image ${idx + 1}`}
            >
              { }
              <img src={img} alt={`${name} thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && validImages.length > 0 && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Close */}
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors z-10"
            aria-label="Close lightbox"
          >
            <X size={24} />
          </button>

          {/* Prev */}
          {validImages.length > 1 && (
            <button
              onClick={prev}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors z-10"
              aria-label="Previous image"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          {/* Image */}
          <div className="max-w-[90vw] max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
            { }
            <img
              src={validImages[activeIdx]}
              alt={`${name} - full view ${activeIdx + 1}`}
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
            <p className="text-center text-white/80 text-sm mt-3">
              {name} — Image {activeIdx + 1} of {validImages.length}
            </p>
          </div>

          {/* Next */}
          {validImages.length > 1 && (
            <button
              onClick={next}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors z-10"
              aria-label="Next image"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
