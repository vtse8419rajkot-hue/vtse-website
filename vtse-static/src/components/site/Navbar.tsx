"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Menu, X, Phone, Quote } from "lucide-react";
import { VTSE } from "@/lib/constants";
import AdminLoginModal from "./AdminLoginModal";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/#products" },
  { label: "Categories", href: "/#categories" },
  { label: "Why VTSE", href: "/#why-vtse" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogoClick = (e: React.MouseEvent) => {
    // 5-click logo trigger for admin
    clickCountRef.current += 1;
    if (clickTimerRef.current) clearTimeout(clickTimerRef.current);
    clickTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 1500);
    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      setAdminOpen(true);
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled ? "glass shadow-md border-b border-teal-600/10" : "bg-transparent"
        }`}
      >
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between">
          {/* Logo — 5-click admin trigger */}
          <div
            onClick={handleLogoClick}
            className="flex items-center gap-2.5 shrink-0 select-none cursor-pointer"
            aria-label="VTSE Home"
          >
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-white/95 p-1.5 shadow-md flex items-center justify-center shrink-0">
              <img src={VTSE.logo} alt="VTSE Logo" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col leading-none">
              <span className={`font-bold text-base sm:text-lg tracking-tight ${scrolled ? "text-teal-800" : "text-white"}`}>
                VTSE
              </span>
              <span className={`text-[9px] sm:text-[10px] font-medium ${scrolled ? "text-teal-600" : "text-teal-100"}`}>
                Vishvakarma Techno Steel Equipments
              </span>
            </div>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <Link key={link.label} href={link.href} className={`text-sm font-medium transition-colors ${scrolled ? "text-slate-700 hover:text-teal-700" : "text-white/90 hover:text-white"}`}>
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right buttons */}
          <div className="flex items-center gap-2">
            <Link href="tel:+919998528142" className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-white bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2 hover:bg-white/20 transition-colors">
              <Phone size={14} /> Call
            </Link>
            <Link href="/#contact" className="flex items-center gap-1.5 text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg px-3 sm:px-4 py-2 transition-colors shadow-sm">
              <Quote size={14} /> <span className="hidden sm:inline">Request Quote</span>
            </Link>
            <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="w-5 h-5 text-white" /> : <Menu className="w-5 h-5 text-white" />}
            </button>
          </div>
        </nav>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden glass border-t border-teal-600/10 px-4 py-4 space-y-3">
            {NAV_LINKS.map((link) => (
              <Link key={link.label} href={link.href} onClick={() => setMobileOpen(false)} className="block text-sm font-medium text-slate-700 hover:text-teal-700">
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Admin Login Modal */}
      <AdminLoginModal open={adminOpen} onClose={() => setAdminOpen(false)} />
    </>
  );
}
