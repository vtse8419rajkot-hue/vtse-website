"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Phone, Mail, MapPin, Clock, Send, MessageCircle, Loader2 } from "lucide-react";
import { VTSE } from "@/lib/constants";
import { toast } from "sonner";

export default function ContactSection({ content = {} as any }: { content?: any }) {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    company: "",
    email: "",
    mobile: "",
    gst: "",
    city: "",
    message: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.mobile) {
      toast.error("Please fill in your name and mobile number");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to submit");

      // Build WhatsApp message and open in NEW TAB
      const msg = `*New Quote Request - VTSE*%0A%0A*Name:* ${encodeURIComponent(form.name)}%0A*Company:* ${encodeURIComponent(form.company)}%0A*Mobile:* ${encodeURIComponent(form.mobile)}%0A*Email:* ${encodeURIComponent(form.email)}%0A*GST:* ${encodeURIComponent(form.gst)}%0A*City:* ${encodeURIComponent(form.city)}%0A%0A*Message:*%0A${encodeURIComponent(form.message)}`;
      window.open(`${VTSE.whatsapp}?text=${msg}`, "_blank", "noopener,noreferrer");

      toast.success("Quote request sent! We'll contact you soon.");
      setForm({ name: "", company: "", email: "", mobile: "", gst: "", city: "", message: "" });
    } catch {
      toast.error("Something went wrong. Please try WhatsApp directly.");
    } finally {
      setLoading(false);
    }
  };

  const contactInfo = [
    { icon: Phone, label: "Call / WhatsApp", value: VTSE.phone, href: `tel:${VTSE.phoneRaw}` },
    { icon: Mail, label: "Email", value: VTSE.email, href: `mailto:${VTSE.email}` },
    { icon: MapPin, label: "Location", value: VTSE.address, href: VTSE.mapsUrl },
    { icon: Clock, label: "Business Hours", value: VTSE.hours, href: null },
  ];

  return (
    <section id="contact" className="py-16 sm:py-24 bg-background scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
            {content.contactSubtitle || "Get in Touch"}
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            {content.contactTitle || "Request a Quote"}
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Fill out the form and we'll respond on WhatsApp with a detailed
            quotation. Or reach us directly using the contact details.
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Contact info */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-2 space-y-4"
          >
            <div className="p-6 rounded-2xl bg-teal-gradient text-white">
              <h3 className="font-bold text-lg mb-4">Contact Information</h3>
              <div className="space-y-4">
                {contactInfo.map((c) => {
                  const Icon = c.icon;
                  const content = (
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-teal-100/80 text-xs">{c.label}</div>
                        <div className="font-medium text-sm">{c.value}</div>
                      </div>
                    </div>
                  );
                  return c.href ? (
                    <a key={c.label} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="block hover:opacity-80 transition-opacity">
                      {content}
                    </a>
                  ) : (
                    <div key={c.label}>{content}</div>
                  );
                })}
              </div>
              <a
                href={VTSE.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 w-full inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold px-4 py-3 rounded-xl transition-colors"
              >
                <MessageCircle size={18} /> Chat on WhatsApp
              </a>
            </div>

            {/* Map — Google Maps embed (works with output=embed, no API key) */}
            <div className="rounded-2xl overflow-hidden border border-border shadow-sm">
              <iframe
                src="https://maps.google.com/maps?q=22.461283,70.9038631&z=15&output=embed"
                width="100%"
                height="250"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                title="VTSE Location — Rajkot"
              />
            </div>
          </motion.div>

          {/* Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-3"
          >
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-2xl bg-card border border-border shadow-sm space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Full Name *" name="name" value={form.name} onChange={handleChange} required />
                <Field label="Company Name" name="company" value={form.company} onChange={handleChange} />
                <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} />
                <Field label="Mobile Number *" name="mobile" type="tel" value={form.mobile} onChange={handleChange} required />
                <Field label="GST Number" name="gst" value={form.gst} onChange={handleChange} />
                <Field label="City" name="city" value={form.city} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Message</label>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Tell us about your requirements..."
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-teal-600 to-teal-700 text-white font-semibold px-6 py-3.5 rounded-xl hover:shadow-lg disabled:opacity-60 transition-all"
              >
                {loading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Submitting...</>
                ) : (
                  <>Submit & Open WhatsApp <Send size={17} /></>
                )}
              </button>
              <p className="text-xs text-slate-400 text-center">
                Your details are saved securely and sent to our sales team via WhatsApp.
              </p>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Field({
  label, name, value, onChange, type = "text", required,
}: {
  label: string; name: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string; required?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
      />
    </div>
  );
}
