"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Phone, Mail, MapPin, Clock, Send, MessageCircle, Loader2, CheckCircle2 } from "lucide-react";
import { VTSE } from "@/lib/constants";
import { postAPI } from "@/lib/api";

export default function ContactSection({ content = {} as any }: { content?: any }) {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    company: "",
    email: "",
    countryCode: "+91",
    mobile: "",
    gst: "",
    city: "",
    message: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.mobile) {
      alert("Please fill in your name and mobile number");
      return;
    }
    setLoading(true);
    try {
      await postAPI("/api/quote", {
        name: form.name,
        company: form.company,
        email: form.email,
        mobile: form.countryCode + " " + form.mobile,
        gst: form.gst,
        city: form.city,
        message: form.message,
      });

      const msg = `*New Quote Request - VTSE*%0A%0A*Name:* ${encodeURIComponent(form.name)}%0A*Company:* ${encodeURIComponent(form.company)}%0A*Mobile:* ${encodeURIComponent(form.countryCode + " " + form.mobile)}%0A*Email:* ${encodeURIComponent(form.email)}%0A*GST:* ${encodeURIComponent(form.gst)}%0A*City:* ${encodeURIComponent(form.city)}%0A%0A*Message:*%0A${encodeURIComponent(form.message)}`;
      window.open(`${VTSE.whatsapp}?text=${msg}`, "_blank", "noopener,noreferrer");

      setSubmitted(true);
      setForm({ name: "", company: "", email: "", countryCode: "+91", mobile: "", gst: "", city: "", message: "" });
      setTimeout(() => setSubmitted(false), 4000);
    } catch {
      alert("Something went wrong. Please try WhatsApp directly.");
    } finally {
      setLoading(false);
    }
  };

  const contactInfo = [
    { icon: Phone, label: "Call / WhatsApp", value: VTSE.phone, href: `tel:${VTSE.phoneRaw}` },
    { icon: Mail, label: "Email", value: VTSE.email, href: `mailto:${VTSE.email}` },
    { icon: MapPin, label: "Location", value: VTSE.address, href: VTSE.mapsUrl },
    { icon: Clock, label: "Business Hours", value: VTSE.hours, href: null as string | null },
  ];

  return (
    <section id="contact" className="py-16 sm:py-24 scroll-mt-20" style={{ background: "var(--background)" }}>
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
                  const inner = (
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
                    <a
                      key={c.label}
                      href={c.href}
                      target={c.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="block hover:opacity-80 transition-opacity"
                    >
                      {inner}
                    </a>
                  ) : (
                    <div key={c.label}>{inner}</div>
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

            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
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

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-3"
          >
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Full Name *" name="name" value={form.name} onChange={handleChange} required />
                <Field label="Company Name" name="company" value={form.company} onChange={handleChange} />
                <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} />
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Mobile Number *</label>
                  <div className="flex gap-2">
                    <select
                      name="countryCode"
                      value={form.countryCode}
                      onChange={handleChange}
                      className="px-2 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 shrink-0"
                      style={{ minWidth: "90px" }}
                    >
                      <option value="+91">🇮🇳 +91</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+44">🇬🇧 +44</option>
                      <option value="+971">🇦🇪 +971</option>
                      <option value="+966">🇸🇦 +966</option>
                      <option value="+965">🇰🇼 +965</option>
                      <option value="+974">🇶🇦 +974</option>
                      <option value="+968">🇴🇲 +968</option>
                      <option value="+973">🇧🇭 +973</option>
                      <option value="+92">🇵🇰 +92</option>
                      <option value="+880">🇧🇩 +880</option>
                      <option value="+94">🇱🇰 +94</option>
                      <option value="+977">🇳🇵 +977</option>
                      <option value="+61">🇦🇺 +61</option>
                      <option value="+65">🇸🇬 +65</option>
                      <option value="+60">🇲🇾 +60</option>
                      <option value="+27">🇿🇦 +27</option>
                      <option value="+234">🇳🇬 +234</option>
                      <option value="+254">🇰🇪 +254</option>
                      <option value="+49">🇩🇪 +49</option>
                      <option value="+33">🇫🇷 +33</option>
                      <option value="+34">🇪🇸 +34</option>
                      <option value="+39">🇮🇹 +39</option>
                      <option value="+31">🇳🇱 +31</option>
                      <option value="+7">🇷🇺 +7</option>
                      <option value="+86">🇨🇳 +86</option>
                      <option value="+81">🇯🇵 +81</option>
                      <option value="+82">🇰🇷 +82</option>
                    </select>
                    <input
                      name="mobile"
                      type="tel"
                      value={form.mobile}
                      onChange={handleChange}
                      required
                      placeholder="98765 43210"
                      className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                  </div>
                </div>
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
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500 resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-teal-600 to-teal-700 text-white font-semibold px-6 py-3.5 rounded-xl hover:shadow-lg disabled:opacity-60 transition-all"
              >
                {loading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Submitting...</>
                ) : submitted ? (
                  <><CheckCircle2 className="w-5 h-5" /> Submitted! WhatsApp opened in new tab</>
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
        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
      />
    </div>
  );
}
