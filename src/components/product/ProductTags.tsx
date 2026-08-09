"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/**
 * ProductTags — renders SEO hashtags as clickable badges with "Show More / Show Less".
 *
 * IMPORTANT for SEO: ALL tags are rendered in the HTML (Google indexes every tag).
 * Visual collapsing is done via CSS max-height + overflow:hidden — NOT by removing
 * tags from the DOM. This is the same pattern Wikipedia/Amazon use (legitimate SEO,
 * no hidden-text penalty because content IS in the HTML, just visually collapsed).
 *
 * Default: container is max-h-[96px] (shows ~3 tags). "Show More" removes the
 * max-height restriction to reveal all tags.
 */
export default function ProductTags({ tags }: { tags: string[] }) {
  const [expanded, setExpanded] = useState(false);

  if (!tags || tags.length === 0) return null;

  const cleanTags = tags
    .filter((t) => typeof t === "string" && t.trim())
    .map((t) => {
      const clean = t.replace(/^#/, "");
      const display = clean.replace(/([a-z])([A-Z])/g, "$1 $2");
      return { raw: t, clean, display };
    })
    .filter((t) => t.clean.length > 0);

  if (cleanTags.length === 0) return null;

  // Only show the toggle if there are more than 3 tags
  const hasMore = cleanTags.length > 3;

  return (
    <div className="p-5 rounded-xl bg-teal-50/50 border border-teal-100">
      <h2 className="font-bold text-slate-900 mb-3 text-sm uppercase tracking-wide text-teal-600">
        Tags &amp; Keywords
      </h2>
      {/* All tags rendered in HTML for Google; visual collapse via max-height */}
      <div
        className={`overflow-hidden transition-all duration-300 ${
          expanded ? "max-h-none" : "max-h-[96px]"
        }`}
      >
        <div className="flex flex-wrap gap-2">
          {cleanTags.map((tag, i) => (
            <a
              key={`tag-${i}`}
              href={`/machines?q=${encodeURIComponent(tag.display)}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-teal-200 text-teal-700 text-xs font-medium hover:bg-teal-600 hover:text-white hover:border-teal-600 transition-colors"
              title={`Search for ${tag.display}`}
            >
              <span aria-hidden>#</span>
              {tag.display}
            </a>
          ))}
        </div>
      </div>
      {hasMore && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-3 inline-flex items-center gap-1 text-teal-600 text-xs font-semibold hover:text-teal-700"
          aria-expanded={expanded}
        >
          {expanded ? (
            <>Show Less <ChevronUp size={12} /></>
          ) : (
            <>Show More Tags <ChevronDown size={12} /></>
          )}
        </button>
      )}
      <p className="text-[11px] text-slate-500 mt-2">
        Browse related machines by clicking on any tag.
      </p>
    </div>
  );
}
