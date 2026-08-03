"use client";

import Link from "next/link";
import { Phone, Mail, MapPin, Clock, MessageCircle, ArrowUp } from "lucide-react";
import { VTSE } from "@/lib/constants";
import { DynamicIcon } from "./helpers";

export default function Footer({
  socials = [],
  contacts = [],
  content = {} as any,
}: {
  socials: any[];
  contacts: any[];
  content?: any;
}) {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      {/* WhatsApp inquiry bar */}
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
                { }
                <img src={VTSE.logo} alt="VTSE" className="w-full h-full object-contain" />
              </div>
              <div>
                <div className="font-bold text-white">VTSE</div>
                <div className="text-[10px] text-teal-300">Vishvakarma Techno Steel</div>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              {content.footerDescription || "ISO 9001:2015 certified manufacturer of commercial kitchen equipments and food processing machinery in Rajkot, India. 25+ years of engineering excellence."}
            </p>
            {/* Social links */}
            <div className="flex flex-wrap gap-2">
              {socials.map((s) => {
                return (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.platform}
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors"
                    style={{ color: s.color }}
                  >
                    <DynamicIcon name={s.icon} className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm">
              {[
                { label: "Home", href: "#home" },
                { label: "Products", href: "#products" },
                { label: "Categories", href: "#categories" },
                { label: "Why VTSE", href: "#why-vtse" },
                { label: "About Us", href: "#about" },
                { label: "Blog", href: "/blog" },
                { label: "Contact", href: "#contact" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-slate-400 hover:text-teal-300 transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact info */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">
              Contact Us
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <a href={`tel:${(content.footerPhone || VTSE.phone).replace(/[^0-9+]/g, "")}`} className="text-slate-400 hover:text-teal-300">
                  {content.footerPhone || VTSE.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <a href={`mailto:${content.footerEmail || VTSE.email}`} className="text-slate-400 hover:text-teal-300 break-all">
                  {content.footerEmail || VTSE.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <a href={content.footerMapsUrl || VTSE.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-teal-300">
                  {content.footerAddress || VTSE.address}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                <span className="text-slate-400">{content.footerHours || VTSE.hours}</span>
              </li>
            </ul>
          </div>

          {/* Our Team */}
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wide">
              Our Team
            </h4>
            <div className="space-y-3">
              {contacts.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
                  <div className="flex items-center justify-between mb-1.5">
                    <div>
                      <div className="font-medium text-white text-sm">{c.name}</div>
                      <div className="text-[11px] text-teal-300">{c.role}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${c.phone.replace(/\s/g, "")}`}
                      aria-label={`Call ${c.name}`}
                      className="w-7 h-7 rounded-md bg-slate-700 hover:bg-teal-600 flex items-center justify-center transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-white" />
                    </a>
                    <a
                      href={`https://wa.me/${c.whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp ${c.name}`}
                      className="w-7 h-7 rounded-md bg-slate-700 hover:bg-green-600 flex items-center justify-center transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-white" />
                    </a>
                    <a
                      href={`mailto:${c.email}`}
                      aria-label={`Email ${c.name}`}
                      className="w-7 h-7 rounded-md bg-slate-700 hover:bg-amber-600 flex items-center justify-center transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-white" />
                    </a>
                    <span className="text-[11px] text-slate-400 ml-1">{c.phone}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {VTSE.name}. All rights reserved. • ISO
            9001:2015 Certified • Made in India 🇮🇳
          </p>
          <div className="flex items-center gap-4">
            <Link href="/reviews" className="hover:text-teal-300">Reviews</Link>
            <Link href="/clients" className="hover:text-teal-300">Clients</Link>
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
