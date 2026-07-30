"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Menu, X, Phone, Quote } from "lucide-react";
import { useUI } from "@/lib/store";
import { VTSE } from "@/lib/constants";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Products", href: "#products" },
  { label: "Categories", href: "#categories" },
  { label: "Why VTSE", href: "#why-vtse" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clicks, setClicks] = useState(0);
  const openAdmin = useUI((s) => s.openAdmin);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Admin shortcut: Ctrl + Alt + Shift + A (or with Windows key)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Check for 'A' key with Ctrl + Alt + Shift (Windows key optional)
      if (e.key === "A" || e.key === "a") {
        if (e.ctrlKey && e.altKey && e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          openAdmin();
          return false;
        }
      }
    };
    // Use capture phase to catch before browser
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [openAdmin]);

  // 5-click logo trigger (handled in click handler via ref to avoid effect setState)
  const clickCountRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onLogoClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      clickCountRef.current += 1;
      setClicks(clickCountRef.current);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        clickCountRef.current = 0;
        setClicks(0);
      }, 1500);
      if (clickCountRef.current >= 5) {
        clickCountRef.current = 0;
        setClicks(0);
        openAdmin();
      }
    },
    [openAdmin]
  );

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? "glass shadow-md border-b border-teal-600/10"
          : "bg-transparent"
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
        {/* Logo */}
        <a
          href="#home"
          onClick={onLogoClick}
          className="flex items-center gap-2.5 shrink-0 select-none cursor-pointer"
          aria-label="VTSE Home"
          title={clicks > 0 ? `${5 - clicks} more click${5 - clicks > 1 ? "s" : ""} for admin` : "VTSE Home"}
        >
          <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-white/95 dark:bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
            { }
            <img
              src={VTSE.logo}
              alt="VTSE Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col leading-none">
            <span className={`font-bold text-base sm:text-lg tracking-tight ${scrolled ? "text-teal-800" : "text-white"}`}>
              VTSE
            </span>
            <span className={`text-[9px] sm:text-[10px] font-medium ${scrolled ? "text-teal-600" : "text-teal-100"}`}>
              Vishvakarma Techno Steel
            </span>
          </div>
        </a>

        {/* Desktop nav */}
        <div className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                scrolled
                  ? "text-slate-700 hover:text-teal-700 hover:bg-teal-50"
                  : "text-white/90 hover:text-white hover:bg-white/10"
              }`}
            >
              {l.label}
            </a>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <a
            href={`tel:${VTSE.phoneRaw}`}
            className={`hidden sm:inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-md transition-colors ${
              scrolled ? "text-teal-700 hover:bg-teal-50" : "text-white hover:bg-white/10"
            }`}
          >
            <Phone size={15} />
            <span className="hidden md:inline">Call</span>
          </a>
          <a
            href="#contact"
            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:shadow-md hover:from-amber-600 hover:to-amber-700 transition-all"
          >
            <Quote size={15} />
            <span className="hidden sm:inline">Request Quote</span>
            <span className="sm:hidden">Quote</span>
          </a>
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className={`lg:hidden p-2 rounded-md ${scrolled ? "text-slate-700" : "text-white"}`}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden glass border-t border-teal-600/10">
          <div className="px-4 py-3 space-y-1">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 rounded-md"
              >
                {l.label}
              </a>
            ))}
            <a
              href={`tel:${VTSE.phoneRaw}`}
              className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-teal-700"
            >
              <Phone size={16} /> {VTSE.phone}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
