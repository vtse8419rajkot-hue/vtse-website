"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Phone, Loader2, CheckCircle2, Tag } from "lucide-react";
import { VTSE } from "@/lib/constants";

interface CartLeadPopupProps {
  open: boolean;
  productName: string;
  productModel: string;
  onClose: () => void;
  onSuccess: () => void; // proceed to add to cart
}

export default function CartLeadPopup({ open, productName, productModel, onClose, onSuccess }: CartLeadPopupProps) {
  const [mobile, setMobile] = useState("");
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setMobile("");
      setName("");
      setCountryCode("+91");
      setDone(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobile.trim() || mobile.replace(/\D/g, "").length < 10) {
      return;
    }
    setLoading(true);
    try {
      // Save to DB via quote API
      await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || "Cart Lead",
          mobile: `${countryCode} ${mobile.trim()}`,
          message: `Interested in: ${productName} (${productModel})`,
        }),
      });

      // Send WhatsApp message (background)
      const waMsg = `*New Cart Lead - VTSE*%0A%0A*Product:* ${encodeURIComponent(productName)} (${encodeURIComponent(productModel)})%0A*Customer Name:* ${encodeURIComponent(name || "Not provided")}%0A*Mobile:* ${encodeURIComponent(countryCode + " " + mobile)}%0A%0A_Please call back for follow-up_`;
      try {
        fetch(`${VTSE.whatsapp}?text=${waMsg}`, { mode: "no-cors" }).catch(() => {});
      } catch {}

      // Save number + name to localStorage so popup doesn't show again
      localStorage.setItem("vtse_customer_mobile", mobile.trim());
      localStorage.setItem("vtse_customer_name", name.trim());

      setDone(true);
      setTimeout(() => {
        onClose();
        onSuccess();
      }, 1500);
    } catch (e) {
      // Even if API fails, proceed to add to cart
      setDone(true);
      setTimeout(() => {
        onClose();
        onSuccess();
      }, 1500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[300] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: "spring", damping: 25 }}
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={onClose} className="absolute top-3 right-3 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </button>

            {done ? (
              <div className="text-center py-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 mb-1">Thank you! ✅</h2>
                <p className="text-slate-500 text-sm">Product added to cart. Our team will call you soon!</p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center">
                    <Tag className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Get Best Price! 💰</h2>
                    <p className="text-[11px] text-slate-400">Enter your number for a callback</p>
                  </div>
                </div>

                <div className="mb-3 p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-500">Adding to cart:</p>
                  <p className="text-sm font-medium text-slate-800 line-clamp-1">{productName}</p>
                  <p className="text-[11px] text-slate-400 font-mono">{productModel}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-2">
                  <input
                    type="text"
                    placeholder="Your name (optional)"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="px-2 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 shrink-0"
                      style={{ minWidth: "85px" }}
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
                    <div className="relative flex-1">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        placeholder="Mobile number *"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        required
                        autoFocus
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading || mobile.replace(/\D/g, "").length < 10}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                    ) : (
                      <>Add to Cart & Get Quote</>
                    )}
                  </button>
                </form>
                <p className="text-[10px] text-slate-400 text-center mt-2">
                  🔒 Your number is safe. We'll call you with the best price.
                </p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
