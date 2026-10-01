"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, MessageCircle, ArrowUp } from "lucide-react";
import { VTSE, SOCIALS_FALLBACK } from "@/lib/constants";
import { DynamicIcon } from "./helpers";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://vtse-api.vtse-rjt.workers.dev";

export default function Footer({
  socials = [],
  contacts = [],
  content = {} as any,
}: {
  socials: any[];
  contacts: any[];
  content?: any;
}) {
  // Three independent states — auto-fetch from API if the respective
  // prop is empty (this makes the Footer self-sufficient on dynamic
  // product / category pages where the parent only passes content={}).
  const [footerContacts, setFooterContacts] = useState<any[]>(contacts || []);
  const [socialLinksState, setSocialLinksState] = useState<any[]>(socials || []);
  const [siteContent, setSiteContent] = useState<any>(content || {});

  // Auto-fetch footer contacts if not provided via props
  useEffect(() => {
    if (Array.isArray(contacts) && contacts.length > 0) {
      setFooterContacts(contacts);
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/footer-contacts`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setFooterContacts(list);
      })
      .catch(() => {
        if (!cancelled) setFooterContacts([]);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contacts?.length]);

  // Auto-fetch social links if not provided via props
  useEffect(() => {
    if (Array.isArray(socials) && socials.length > 0) {
      setSocialLinksState(socials);
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/social-links`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setSocialLinksState(
          list.length > 0
            ? list
            : SOCIALS_FALLBACK.map((s, i) => ({
                id: `fb-${i}`,
                ...s,
                color: s.color,
              })),
        );
      })
      .catch(() => {
        if (!cancelled)
          setSocialLinksState(
            SOCIALS_FALLBACK.map((s, i) => ({
              id: `fb-${i}`,
              ...s,
              color: s.color,
            })),
          );
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socials?.length]);

  // Auto-fetch site content if not provided via props
  useEffect(() => {
    if (content && Object.keys(content || {}).length > 0) {
      setSiteContent(content);
      return;
    }
    let cancelled = false;
    fetch(`${API_URL}/api/content`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((data) => {
        if (cancelled) return;
        setSiteContent(data || {});
      })
      .catch(() => {
        if (!cancelled) setSiteContent({});
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  // ─────────────────────────────────────────────────────────────
  // Newsletter subscription state (added — Feature 1)
  // ─────────────────────────────────────────────────────────────
  const [subEmail, setSubEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subMsg, setSubMsg] = useState("");
  const [subMsgType, setSubMsgType] = useState<"success" | "error">("success");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subEmail.trim()) return;
    setSubscribing(true);
    setSubMsg("");
    try {
      const res = await fetch(`${API_URL}/api/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: subEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubMsg("✓ Subscribed! Thank you for joining.");
        setSubMsgType("success");
        setSubEmail("");
      } else {
        setSubMsg(data.error || "Failed to subscribe");
        setSubMsgType("error");
      }
    } catch {
      setSubMsg("Failed to subscribe. Please try again.");
      setSubMsgType("error");
    }
    setSubscribing(false);
    setTimeout(() => setSubMsg(""), 5000);
  };

  // Alias siteContent as `c` for brevity (per task spec).
  const c = siteContent || {};

  const socialLinks =
    socialLinksState && socialLinksState.length > 0
      ? socialLinksState
      : SOCIALS_FALLBACK.map((s, i) => ({ id: `fb-${i}`, ...s, color: s.color }));

  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      <div className="bg-teal-gradient">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-white font-medium text-sm sm:text-base">
            Need a quick inquiry? Chat with us on WhatsApp!
          </p>
          <a
            href={VTSE.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold px-5 py-2.5 rounded-lg transition-colors text-sm"
          >
            <MessageCircle size={18} /> WhatsApp Now
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company info */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-12 h-12 bg-white rounded-lg p-1.5 flex items-center justify-center shrink-0">
                <img src={VTSE.logo} alt="VTSE" className="w-full h-full object-contain" />
              </div>
              <div>
                <div className="font-bold text-white">VTSE</div>
                <div className="text-[10px] text-teal-300">{VTSE.name}</div>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              {c.footerDescription ||
                "ISO 9001:2015 certified manufacturer of commercial kitchen equipments and food processing machinery in Rajkot, India. 25+ years of engineering excellence."}
            </p>
            <div className="flex flex-wrap gap-2">
              {socialLinks.map((s) => (
                <a
                  key={s.id || s.platform}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.platform}
                  className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors"
                  style={{ color: s.color }}
                >
                  <DynamicIcon name={s.icon} className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              {[
                { label: "Home", href: "/" },
                { label: "Products", href: "/#products" },
                { label: "Categories", href: "/#categories" },
                { label: "Why VTSE", href: "/#why-vtse" },
                { label: "About Us", href: "/#about" },
                { label: "Machines", href: "/machines" },
                { label: "Contact", href: "/#contact" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-slate-400 hover:text-teal-300 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2 border-t border-slate-700 mt-2">
                <Link href="/privacy-policy/" className="text-slate-500 hover:text-teal-300 transition-colors text-xs">Privacy Policy</Link>
              </li>
              <li><Link href="/terms/" className="text-slate-500 hover:text-teal-300 transition-colors text-xs">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-policy/" className="text-slate-500 hover:text-teal-300 transition-colors text-xs">Refund Policy</Link></li>
              <li><Link href="/shipping-policy/" className="text-slate-500 hover:text-teal-300 transition-colors text-xs">Shipping Policy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">Contact Us</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <a href={`tel:${(c.footerPhone || VTSE.phone).replace(/[^0-9+]/g, "")}`} className="text-slate-400 hover:text-teal-300">
                  {c.footerPhone || VTSE.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <a href={`mailto:${c.footerEmail || VTSE.email}`} className="text-slate-400 hover:text-teal-300 break-all">
                  {c.footerEmail || VTSE.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <a href={c.footerMapsUrl || VTSE.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-teal-300">
                  {c.footerAddress || VTSE.address}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <span className="text-slate-400">{c.footerHours || VTSE.hours}</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">Our Team</h4>
            <div className="space-y-3">
              {(footerContacts || []).map((ct) => (
                <div key={ct.id} className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
                  <div className="flex items-center justify-between mb-1.5">
                    <div>
                      <div className="font-medium text-white text-sm">{ct.name}</div>
                      <div className="text-[11px] text-teal-300">{ct.role}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${ct.phone?.replace(/\s/g, "")}`}
                      aria-label={`Call ${ct.name}`}
                      className="w-7 h-7 rounded-md bg-slate-700 hover:bg-teal-600 flex items-center justify-center transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-white" />
                    </a>
                    <a
                      href={`https://wa.me/${ct.whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp ${ct.name}`}
                      className="w-7 h-7 rounded-md bg-slate-700 hover:bg-green-600 flex items-center justify-center transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-white" />
                    </a>
                    <a
                      href={`mailto:${ct.email}`}
                      aria-label={`Email ${ct.name}`}
                      className="w-7 h-7 rounded-md bg-slate-700 hover:bg-amber-600 flex items-center justify-center transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-white" />
                    </a>
                    <span className="text-[11px] text-slate-400 ml-1">{ct.phone}</span>
                  </div>
                </div>
              ))}
              {footerContacts.length === 0 && (
                <p className="text-xs text-slate-500">Team contacts loading…</p>
              )}
            </div>
          </div>
        </div>

        {/* Subscription Box — added (Feature 1) */}
        <div className="mt-8 pt-8 border-t border-slate-800">
          <div className="max-w-md mx-auto text-center">
            <h4 className="font-semibold text-white mb-2 text-sm uppercase tracking-wide">Stay Updated</h4>
            <p className="text-xs text-slate-400 mb-4">Subscribe to get notified about new products and updates</p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="flex-1 px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-600 to-teal-700 text-white text-sm font-semibold hover:from-teal-700 hover:to-teal-800 disabled:opacity-50 transition-all shrink-0"
              >
                {subscribing ? "..." : "Subscribe"}
              </button>
            </form>
            {subMsg && (
              <p className={`text-xs mt-2 ${subMsgType === 'error' ? 'text-red-400' : 'text-green-400'}`}>{subMsg}</p>
            )}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {VTSE.name}. All rights reserved. • ISO
            9001:2015 Certified • Made in India 🇮🇳
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex items-center gap-1 hover:text-teal-300"
            >
              Back to top <ArrowUp size={12} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
