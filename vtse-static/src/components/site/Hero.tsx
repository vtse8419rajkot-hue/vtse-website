"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MessageCircle, ShieldCheck, Factory, Wrench } from "lucide-react";
import { VTSE } from "@/lib/constants";

export default function Hero({ content = {} as any }: { content?: any }) {
  // Use the site-image API URL directly. When there's a custom image, it returns it
  // (content-type: image/jpeg). When there's no custom, it 302-redirects to the default
  // /images/hero-bg.jpg file. The browser follows the redirect transparently.
  // Cache-busting via Date.now() ensures fresh image after admin uploads a new one.
  const [heroImage, setHeroImage] = useState<string>("/images/hero-bg.jpg");
  const [imgKey, setImgKey] = useState<number>(0);
  useEffect(() => {
    // Check if there's a custom hero image (admin upload). We do a HEAD-like fetch
    // to the site-image API; if it returns 200 with image content-type (not a 302
    // redirect to default), we use the API URL directly as the img src.
    fetch("/api/site-image/hero", { method: "GET", redirect: "follow" })
      .then((r) => {
        if (r.ok && (r.headers.get("content-type") || "").includes("image")) {
          // r.url is the FINAL url after redirect:
          // - custom image → /api/site-image/hero (stayed, no redirect)
          // - default → /images/hero-bg.jpg (redirected)
          const finalUrl = r.url;
          // If final URL contains "/api/site-image/", it means custom image is active
          if (finalUrl.includes("/api/site-image/")) {
            setHeroImage(`/api/site-image/hero?t=${Date.now()}`);
          } else {
            setHeroImage("/images/hero-bg.jpg");
          }
        }
      })
      .catch(() => setHeroImage("/images/hero-bg.jpg"));
  }, [imgKey]);

  // Listen for admin image changes (when user uploads new image in another tab)
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === "vtse_image_updated") setImgKey((k) => k + 1);
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const STATS = [
    { value: content.stat1Value || "25+", label: content.stat1Label || "Years Experience" },
    { value: content.stat2Value || "500+", label: content.stat2Label || "Machines Installed" },
    { value: content.stat3Value || "70+", label: content.stat3Label || "Machine Models" },
  ];

  return (
    <section id="home" className="relative min-h-screen flex items-center overflow-hidden pt-20">
      {/* Background image + teal gradient overlay */}
      <div className="absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImage}
          alt="VTSE manufacturing facility"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F2B23]/95 via-[#0d6b6b]/90 to-[#062f2f]/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(230,162,60,0.18),transparent_50%)]" />
      </div>

      {/* Decorative blobs */}
      <div className="absolute top-20 right-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl animate-float-slow" />
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-teal-400/10 rounded-full blur-3xl" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-28 w-full">
        <div className="max-w-3xl">
          {/* Logo + badge */}
          <motion.div
            initial={{ opacity: 1, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-4 mb-6"
          >
            <div className="w-20 h-20 bg-white rounded-2xl p-2 shadow-lg flex items-center justify-center">
              <img src={VTSE.logo} alt="VTSE Logo" className="w-full h-full object-contain" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-semibold tracking-wide uppercase">
              <ShieldCheck size={13} /> ISO 9001:2015 Certified
            </span>
          </motion.div>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 1, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-teal-200 text-sm sm:text-base font-medium tracking-wide uppercase mb-3"
          >
            {content.heroTagline || VTSE.tagline}
          </motion.p>

          {/* Main heading with gold gradient */}
          <motion.h1
            initial={{ opacity: 1, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] text-white mb-5"
          >
            {content.heroHeading || "Commercial Kitchen Equipment Manufacturer in Rajkot, India"}
          </motion.h1>

          {/* Description */}
          <motion.p
            initial={{ opacity: 1, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-teal-100/90 text-base sm:text-lg max-w-2xl mb-8 leading-relaxed"
          >
            {content.heroDescription || "Vishvakarma Techno Steel Equipments manufactures premium SS 304 commercial kitchen equipments and food processing machinery with 25+ years of engineering excellence. Built to last, serviced for life."}
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 1, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-3 mb-12"
          >
            <a
              href="#products"
              className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold px-6 py-3.5 rounded-xl shadow-lg hover:shadow-amber-500/30 hover:scale-[1.02] transition-all"
            >
              {content.heroCta1 || "Explore Products"} <ArrowRight size={18} />
            </a>
            <a
              href={VTSE.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white/10 backdrop-blur border border-white/30 text-white font-semibold px-6 py-3.5 rounded-xl hover:bg-white/20 transition-all"
            >
              <MessageCircle size={18} /> {content.heroCta2 || "Get Quote on WhatsApp"}
            </a>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 1, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="grid grid-cols-3 gap-4 sm:gap-8 max-w-xl"
          >
            {STATS.map((s: any) => (
              <div key={s.label} className="text-center sm:text-left">
                <div className="text-3xl sm:text-4xl font-bold text-gold-gradient">{s.value}</div>
                <div className="text-teal-200/80 text-xs sm:text-sm mt-1">{s.label}</div>
              </div>
            ))}
          </motion.div>

          {/* Trust line */}
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="flex flex-wrap items-center gap-4 mt-10 text-teal-200/70 text-xs"
          >
            <span className="flex items-center gap-1.5"><Factory size={13} /> Made in India</span>
            <span className="flex items-center gap-1.5"><ShieldCheck size={13} /> 1-Year Warranty</span>
            <span className="flex items-center gap-1.5"><Wrench size={13} /> Lifetime Service</span>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 hidden sm:block">
        <div className="w-6 h-10 border-2 border-white/30 rounded-full flex items-start justify-center p-1.5">
          <div className="w-1 h-2 bg-white/60 rounded-full animate-bounce" />
        </div>
      </div>
    </section>
  );
}
