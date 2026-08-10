"use client";

import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ShoppingCart, Trash2, Plus, Minus, Send, Loader2, X } from "lucide-react";
import { useCart } from "@/lib/store";
import { VTSE } from "@/lib/constants";
import { toast } from "sonner";

export default function CartSystem() {
  const { items, isOpen, setOpen, removeItem, updateQty, clearCart, totalItems } = useCart();
  const [checkout, setCheckout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ customerName: "", companyName: "", countryCode: "+91", mobile: "", email: "", gstNumber: "" });
  const [reminder, setReminder] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Hydration guard — only show cart UI after mount to prevent SSR mismatch
  useEffect(() => setMounted(true), []);

  // 3-day reminder notification (now handled by NotificationService via browser notifications)
  // This in-app toast is a fallback for when notifications are not granted
  useEffect(() => {
    const lastNotified = localStorage.getItem("vtse-cart-reminder");
    const now = Date.now();
    if (items.length > 0 && (!lastNotified || now - Number(lastNotified) > 3 * 24 * 60 * 60 * 1000)) {
      const t = setTimeout(() => {
        setReminder(true);
        localStorage.setItem("vtse-cart-reminder", String(now));
      }, 4000);
      return () => clearTimeout(t);
    }
  }, [items.length]);

  const total = items.reduce((s, i) => s + i.qty, 0);

  const handleCheckout = async () => {
    if (!form.customerName || !form.mobile) {
      toast.error("Please enter your name and mobile number");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items, totalItems: total }),
      });
      if (!res.ok) throw new Error("Failed");

      // Build WhatsApp message
      let msg = `*New Cart Inquiry - VTSE*%0A%0A*Customer:* ${encodeURIComponent(form.customerName)}%0A*Company:* ${encodeURIComponent(form.companyName)}%0A*Mobile:* ${encodeURIComponent(form.countryCode + " " + form.mobile)}%0A*Email:* ${encodeURIComponent(form.email)}%0A*GST:* ${encodeURIComponent(form.gstNumber)}%0A%0A*Items (${total}):*%0A`;
      items.forEach((item, idx) => {
        msg += `${idx + 1}. ${encodeURIComponent(item.name)} (${encodeURIComponent(item.model)}) - Qty: ${item.qty}%0A`;
      });
      window.open(`${VTSE.whatsapp}?text=${msg}`, "_blank", "noopener,noreferrer");

      toast.success("Order sent to WhatsApp!");
      clearCart();
      setCheckout(false);
      setForm({ customerName: "", companyName: "", countryCode: "+91", mobile: "", email: "", gstNumber: "" });
      setOpen(false);
    } catch {
      toast.error("Failed to submit. Please try WhatsApp directly.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating cart button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 left-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-teal-600 to-teal-700 text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center"
        aria-label="Open cart"
      >
        <ShoppingCart className="w-6 h-6" />
        {mounted && total > 0 && (
          <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center justify-center border-2 border-white">
            {total}
          </span>
        )}
      </button>

      {/* Reminder toast */}
      {reminder && (
        <div className="fixed bottom-24 left-6 z-40 max-w-xs p-4 rounded-xl bg-white shadow-2xl border border-teal-100 animate-fade-up">
          <button onClick={() => setReminder(false)} className="absolute top-2 right-2 text-slate-400 hover:text-slate-600">
            <X size={14} />
          </button>
          <p className="text-sm text-slate-700 pr-4">
            🛒 You have <strong>{total} item{total > 1 ? "s" : ""}</strong> in your cart. Ready to get a quote?
          </p>
          <button
            onClick={() => { setReminder(false); setOpen(true); }}
            className="mt-2 text-xs font-semibold text-teal-700 hover:underline"
          >
            View cart →
          </button>
        </div>
      )}

      {/* Cart drawer */}
      <Sheet open={isOpen} onOpenChange={setOpen}>
        <SheetContent className="w-full sm:max-w-md flex flex-col p-0">
          <SheetHeader className="p-5 border-b border-border">
            <SheetTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-teal-600" />
              Your Cart ({total})
            </SheetTitle>
          </SheetHeader>

          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <ShoppingCart className="w-16 h-16 text-slate-200 mb-4" />
              <p className="text-slate-500 mb-1">Your cart is empty</p>
              <p className="text-slate-400 text-sm mb-4">Add machines to get a quote</p>
              <button
                onClick={() => setOpen(false)}
                className="text-teal-700 font-semibold text-sm hover:underline"
              >
                Browse products →
              </button>
            </div>
          ) : (
            <>
              {/* Items list */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="p-3 rounded-xl border border-border bg-card">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm text-slate-800 line-clamp-2">{item.name}</h4>
                        <p className="text-[11px] text-slate-400 font-mono">{item.model}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{item.capacity}</p>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-slate-400 hover:text-red-500 transition-colors p-1"
                        aria-label="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQty(item.id, item.qty - 1)}
                        className="w-7 h-7 rounded-md border border-border flex items-center justify-center hover:bg-slate-50"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.id, item.qty + 1)}
                        className="w-7 h-7 rounded-md border border-border flex items-center justify-center hover:bg-slate-50"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={clearCart}
                  className="text-xs text-red-500 hover:underline mt-2"
                >
                  Clear all
                </button>
              </div>

              {/* Checkout */}
              <div className="border-t border-border p-4 space-y-3">
                {!checkout ? (
                  <button
                    onClick={() => setCheckout(true)}
                    className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-teal-600 to-teal-700 text-white font-semibold py-3 rounded-xl hover:shadow-lg transition-all"
                  >
                    Proceed to Checkout <Send size={16} />
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <input
                      placeholder="Full Name *"
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                    <input
                      placeholder="Company Name"
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="col-span-2 flex gap-2">
                        <select
                          value={form.countryCode}
                          onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
                          className="px-2 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 shrink-0"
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
                        <input
                          placeholder="Mobile *"
                          value={form.mobile}
                          onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                          className="flex-1 px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                        />
                      </div>
                      <input
                        placeholder="GST"
                        value={form.gstNumber}
                        onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                        className="px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 col-span-2"
                      />
                    </div>
                    <input
                      placeholder="Email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCheckout(false)}
                        className="px-4 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-slate-50"
                      >
                        Back
                      </button>
                      <button
                        onClick={handleCheckout}
                        disabled={loading}
                        className="flex-1 inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg disabled:opacity-60 transition-colors text-sm"
                      >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send size={15} />}
                        Send to WhatsApp
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
