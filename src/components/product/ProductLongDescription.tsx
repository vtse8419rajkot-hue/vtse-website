"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function ProductLongDescription({ fullDesc }: { fullDesc: string }) {
  const [expanded, setExpanded] = useState(false);

  if (!fullDesc) return null;

  return (
    <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
      <h2 className="font-bold text-slate-900 mb-2 text-sm uppercase tracking-wide text-teal-600">Full Details</h2>
      <div className={`overflow-hidden transition-all duration-300 ${expanded ? "max-h-none" : "max-h-[120px]"}`}>
        <p className="text-slate-600 leading-relaxed text-sm whitespace-pre-wrap">{fullDesc}</p>
      </div>
      <button
        onClick={() => setExpanded(!expanded)}
        className="mt-2 inline-flex items-center gap-1 text-teal-600 text-sm font-semibold hover:text-teal-700"
      >
        {expanded ? (
          <>Show Less <ChevronUp size={14} /></>
        ) : (
          <>Read More <ChevronDown size={14} /></>
        )}
      </button>
    </div>
  );
}
