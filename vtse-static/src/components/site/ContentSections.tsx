"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

import { motion } from "framer-motion";
import { ShieldCheck, Truck, Wrench, Zap, Award, Heart, Leaf, Factory, Settings, Star, MessageCircle, Cpu, ArrowRight } from "lucide-react";
import { Stars } from "./helpers";

export function TrustBadges({ content = {} as any }) {
  const TRUST_BADGES = [
    { icon: Award, value: content.trustBadge1Value || "25+", label: content.trustBadge1Label || "Years Experience", color: "text-teal-600" },
    { icon: Truck, value: content.trustBadge2Value || "500+", label: content.trustBadge2Label || "Machines Installed", color: "text-amber-600" },
    { icon: ShieldCheck, value: content.trustBadge3Value || "1-Year", label: content.trustBadge3Label || "Warranty", color: "text-teal-600" },
    { icon: Wrench, value: content.trustBadge4Value || "Free", label: content.trustBadge4Label || "Installation & Demo", color: "text-amber-600" },
  ];
  return (
    <section className="py-10 bg-white border-y border-teal-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {TRUST_BADGES.map((b, i) => {
            const Icon = b.icon;
            return (
              <motion.div
                key={b.label}
                initial={{ opacity: 1, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-br from-teal-50/50 to-transparent border border-teal-100/50"
              >
                <div className="w-12 h-12 rounded-xl bg-teal-600/10 flex items-center justify-center shrink-0">
                  <Icon className={`w-6 h-6 ${b.color}`} />
                </div>
                <div>
                  <div className="text-xl font-bold text-slate-900">{b.value}</div>
                  <div className="text-xs text-slate-500">{b.label}</div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function WhyVTSE({ content = {} as any }) {
  const WHY_VTSE = [
    { icon: ShieldCheck, title: content.whyCard1Title || "1-Year Warranty", desc: content.whyCard1Desc || "Comprehensive warranty on all machines with 2-year motor warranty on select models." },
    { icon: Zap, title: content.whyCard2Title || "40% Energy Saving", desc: content.whyCard2Desc || "Engineered for maximum efficiency, reducing your operating costs significantly." },
    { icon: Heart, title: content.whyCard3Title || "Lifetime Service", desc: content.whyCard3Desc || "We don't just sell machines — we support them for life with genuine spare parts." },
    { icon: Leaf, title: content.whyCard4Title || "SS 304 Grade", desc: content.whyCard4Desc || "Food-grade stainless steel construction for hygiene, durability, and corrosion resistance." },
    { icon: Factory, title: content.whyCard5Title || "Made in India", desc: content.whyCard5Desc || "Proudly manufactured in Rajkot, supporting Make in India with world-class quality." },
    { icon: Award, title: content.whyCard6Title || "ISO 9001:2015", desc: content.whyCard6Desc || "Certified quality management system ensuring consistent excellence in every machine." },
  ];
  return (
    <section id="why-vtse" className="py-16 sm:py-24 scroll-mt-20" style={{ background: "var(--background)" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            Why Choose VTSE
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.whyTitle || "Built Different. Built to Last."}
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            {content.whySubtitle || "Six reasons why 500+ businesses trust VTSE for their commercial kitchen and food processing needs."}
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {WHY_VTSE.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 1, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.4, delay: (i % 3) * 0.1 }}
                className="group p-6 rounded-2xl bg-white border border-slate-200 hover:border-teal-500/40 hover:shadow-lg transition-all"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-600 to-teal-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">{item.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function SpecsShowcase({ content = {} as any }) {
  const SPECS = [
    { icon: Zap, value: content.specCard1Value || "40%", label: content.specCard1Label || "Energy Savings", desc: content.specCard1Desc || "Optimized designs reduce power consumption by up to 40%." },
    { icon: ShieldCheck, value: content.specCard2Value || "SS 304", label: content.specCard2Label || "Food Grade Steel", desc: content.specCard2Desc || "Premium stainless steel for maximum hygiene and longevity." },
    { icon: Wrench, value: content.specCard3Value || "2-Year", label: content.specCard3Label || "Motor Warranty", desc: content.specCard3Desc || "Extended motor warranty on select high-performance machines." },
    { icon: Heart, value: content.specCard4Value || "Lifetime", label: content.specCard4Label || "Service Support", desc: content.specCard4Desc || "Lifetime service and genuine spare parts availability." },
  ];
  return (
    <section className="py-16 sm:py-24 bg-teal-gradient relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(230,162,60,0.12),transparent_60%)]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-semibold uppercase tracking-wide mb-3">
            {content.specsSubtitle || "Specifications That Matter"}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3">
            {content.specsTitle || "Engineering Excellence in Every Detail"}
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SPECS.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.label}
                initial={{ opacity: 1, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="p-6 rounded-2xl bg-white/10 backdrop-blur border border-white/15 text-center"
              >
                <Icon className="w-10 h-10 text-amber-300 mx-auto mb-3" />
                <div className="text-3xl font-bold text-gold-gradient mb-1">{s.value}</div>
                <div className="text-white font-semibold text-sm mb-2">{s.label}</div>
                <p className="text-teal-100/70 text-xs">{s.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function CertificatesSection({ certificates, content = {} as any }: { certificates: any[]; content?: any }) {
  return (
    <section className="py-16 sm:py-24" style={{ background: "var(--background)" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            {content.certificatesSubtitle || "Certifications"}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.certificatesTitle || "Certified Quality You Can Trust"}
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {certificates.map((c, i) => (
            <motion.div
              key={c.id || i}
              initial={{ opacity: 1, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="p-6 rounded-2xl bg-white border border-slate-200 text-center hover:shadow-lg transition-all"
            >
              {c.image ? (
                <div className="w-24 h-24 mx-auto mb-4 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center">
                  <img src={c.image} alt={c.title} className="w-full h-full object-contain" />
                </div>
              ) : (
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
                  <Award className="w-8 h-8 text-white" />
                </div>
              )}
              <h3 className="font-bold text-slate-900 text-sm mb-1">{c.title}</h3>
              <p className="text-slate-500 text-xs">{c.description}</p>
              <p className="text-teal-600 text-[10px] font-medium mt-2 uppercase tracking-wide">
                {c.issuer} {c.date ? `• ${c.date}` : ""}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ content = {} as any }) {
  // Fetch custom about image from API. Uses r.url to detect if custom image is active
  // (no redirect) or if it fell back to default (/images/about-factory.jpg redirect).
  // Cache-busting via Date.now() ensures fresh image after admin uploads a new one.
  const [aboutImage, setAboutImage] = useState<string>("/images/about-factory.jpg");
  const [imgKey, setImgKey] = useState<number>(0);
  useEffect(() => {
    fetch("/api/site-image/about", { method: "GET", redirect: "follow" })
      .then((r) => {
        if (r.ok && (r.headers.get("content-type") || "").includes("image")) {
          if (r.url.includes("/api/site-image/")) {
            setAboutImage(`/api/site-image/about?t=${Date.now()}`);
          } else {
            setAboutImage("/images/about-factory.jpg");
          }
        }
      })
      .catch(() => setAboutImage("/images/about-factory.jpg"));
  }, [imgKey]);

  // Listen for admin image changes
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === "vtse_image_updated") setImgKey((k) => k + 1);
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const ABOUT_STATS = [
    { value: content.aboutStat1Value || "25+", label: content.aboutStat1Label || "Years of Excellence" },
    { value: content.aboutStat2Value || "500+", label: content.aboutStat2Label || "Machines Installed" },
    { value: content.aboutStat3Value || "70+", label: content.aboutStat3Label || "Machine Models" },
    { value: content.aboutStat4Value || "100%", label: content.aboutStat4Label || "SS 304 Construction" },
  ];
  return (
    <section id="about" className="py-16 sm:py-24 bg-gradient-to-b from-background to-teal-50/30 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 1, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative"
          >
            <div className="relative aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl">
              <img
                src={aboutImage}
                alt="VTSE Manufacturing Facility"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -right-6 bg-gradient-to-br from-teal-600 to-teal-700 text-white p-6 rounded-2xl shadow-xl hidden sm:block">
              <div className="text-3xl font-bold">25+</div>
              <div className="text-teal-100 text-sm">Years of Manufacturing Excellence</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 1, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
              About VTSE
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
              {content.aboutTitle || "Vishvakarma Techno Steel Equipments"}
            </h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              {content.aboutDescription || "Based in Rajkot, Gujarat — India's engineering hub — VTSE has been manufacturing premium commercial kitchen equipments and food processing machinery for over 25 years. We are an ISO 9001:2015 certified company committed to quality, durability, and customer satisfaction."}
            </p>
            <p className="text-slate-600 leading-relaxed mb-6">
              With 500+ machines installed across India and abroad, we combine
              traditional craftsmanship with modern engineering to deliver
              equipment that stands the test of time. Every machine is built with
              SS 304 food-grade stainless steel and backed by lifetime service.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              {ABOUT_STATS.map((s) => (
                <div key={s.label} className="text-center sm:text-left">
                  <div className="text-2xl sm:text-3xl font-bold text-teal-700">{s.value}</div>
                  <div className="text-xs text-slate-500">{s.label}</div>
                </div>
              ))}
            </div>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 bg-teal-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-teal-700 transition-colors"
            >
              Get in Touch <ArrowRight size={18} />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function ClientsSection({ clients, content = {} as any }: { clients: any[]; content?: any }) {
  return (
    <section className="py-16 sm:py-20 bg-white border-y border-teal-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            {content.clientsSubtitle || "Valuable Clients"}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.clientsTitle || "Trusted by 500+ Businesses"}
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {clients.map((c, i) => (
            <motion.div
              key={c.id || i}
              initial={{ opacity: 1, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center hover:shadow-md transition-all"
            >
              <div className="w-12 h-12 mx-auto mb-2 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden">
                {c.logo ? (
                  <img src={c.logo} alt={c.companyName} className="w-full h-full object-contain p-1" />
                ) : (
                  <div className="w-full h-full bg-teal-gradient flex items-center justify-center text-white font-bold text-lg">
                    {c.companyName?.charAt(0) || "V"}
                  </div>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-700 line-clamp-2">{c.companyName}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{c.industry}</p>
            </motion.div>
          ))}
        </div>
        {clients.length > 0 && (
          <div className="text-center mt-8">
            <Link href="/clients/" className="inline-flex items-center gap-1.5 text-teal-700 font-semibold text-sm hover:gap-2.5 transition-all">
              View all clients →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export function TestimonialsSection({ reviews, content = {} as any }: { reviews: any[]; content?: any }) {
  return (
    <section className="py-16 sm:py-24 bg-gradient-to-b from-teal-50/30 to-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            {content.testimonialsSubtitle || "Testimonials"}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.testimonialsTitle || "What Our Customers Say"}
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Real reviews from businesses that trust VTSE equipment.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(reviews || []).slice(0, 6).map((r, i) => {
            const rating = r.displayRating || r.rating || 4.5;
            return (
              <motion.div
                key={r.id || i}
                initial={{ opacity: 1, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: (i % 3) * 0.1 }}
                className="p-6 rounded-2xl bg-white border border-slate-200 relative"
              >
                <span className="absolute top-4 right-4 w-8 h-8 text-teal-100">
                  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.17 6A5.001 5.001 0 0 0 2 11v7h7v-7H5a3 3 0 0 1 3-3V6h-.83zm10 0A5.001 5.001 0 0 0 12 11v7h7v-7h-4a3 3 0 0 1 3-3V6h-.83z"/></svg>
                </span>
                <Stars rating={Number(rating)} size={16} />
                <p className="text-slate-600 text-sm leading-relaxed my-4 relative z-10">
                  "{r.reviewText}"
                </p>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
                  <div className="w-10 h-10 rounded-full bg-teal-gradient flex items-center justify-center text-white font-bold">
                    {r.customerName?.charAt(0) || "V"}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{r.customerName}</div>
                    <div className="text-xs text-slate-500">{r.companyName}{r.city ? ` • ${r.city}` : ""}</div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
        {(reviews || []).length > 0 && (
          <div className="text-center mt-8">
            <Link href="/reviews/" className="inline-flex items-center gap-1.5 text-teal-700 font-semibold text-sm hover:gap-2.5 transition-all">
              View all reviews →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export function AICtaSection({ content = {} as any }) {
  return (
    <section className="py-16 sm:py-20 bg-slate-900 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(13,107,107,0.3),transparent_70%)]" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center relative">
        <motion.div
          initial={{ opacity: 1, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center"
        >
          <Cpu className="w-10 h-10 text-white" />
        </motion.div>
        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
          {content.aiCtaTitle || "Powering Smart Kitchens with AI"}
        </h2>
        <p className="text-slate-300 max-w-2xl mx-auto mb-8">
          {content.aiCtaDescription || "From automated cooking kettles to AI-assisted recipe optimization, VTSE is bringing intelligent commercial kitchen technology to modern food businesses. Built to last, engineered to think."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 text-slate-400 text-sm">
          <span className="flex items-center gap-1.5"><MessageCircle size={15} /> Instant Responses</span>
          <span className="flex items-center gap-1.5"><Settings size={15} /> Product Recommendations</span>
          <span className="flex items-center gap-1.5"><Star size={15} /> Multi-Language Support</span>
        </div>
      </div>
    </section>
  );
}

export function BlogPreview({ blogs, content = {} as any }: { blogs: any[]; content?: any }) {
  if (!blogs || blogs.length === 0) return null;
  return (
    <section className="py-16 sm:py-24" style={{ background: "var(--background)" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            {content.blogSubtitle || "Latest from Blog"}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.blogTitle || "Insights & Buying Guides"}
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {blogs.slice(0, 2).map((b, i) => (
            <motion.div
              key={b.id || i}
              initial={{ opacity: 1, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
            >
              <div className="group block p-6 rounded-2xl bg-white border border-slate-200 hover:shadow-lg hover:border-teal-500/40 transition-all h-full">
                <div className="flex items-center gap-2 mb-3">
                  {(b.tags || []).slice(0, 2).map((t: string) => (
                    <span key={t} className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-medium uppercase">
                      {t}
                    </span>
                  ))}
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2 group-hover:text-teal-700 transition-colors line-clamp-2">
                  {b.title}
                </h3>
                <p className="text-slate-500 text-sm line-clamp-3 mb-4">{b.excerpt}</p>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>{b.author}</span>
                  <span>•</span>
                  <span className="text-teal-700 font-semibold group-hover:underline">Read more →</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="text-center mt-8">
          <Link href="/blog" className="text-sm font-semibold text-teal-700 hover:underline">
            View all articles →
          </Link>
        </div>
      </div>
    </section>
  );
}
