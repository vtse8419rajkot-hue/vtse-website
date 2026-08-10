"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Bot, User, Loader2, Sparkles } from "lucide-react";
import { VTSE } from "@/lib/constants";
import { useCart } from "@/lib/store";

interface Msg {
  role: "user" | "assistant";
  content: string;
  chips?: { label: string; productId?: string }[];
}

const SUGGESTIONS = [
  "Show me namkeen making machines",
  "What cooking kettles do you have?",
  "Tell me about your warranty",
  "I need a deep fryer for snacks",
];

export default function AIChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: `Namaste! 🙏 I'm the VTSE AI Assistant. I can help you find the right commercial kitchen or food processing machine, answer questions about specs, pricing, and more. How can I help you today?`,
      chips: SUGGESTIONS.map((s) => ({ label: s })),
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load persisted chat history (last 20 messages) on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("vtse_chat_history");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-20));
        }
      }
    } catch {}
  }, []);

  // Persist chat history
  useEffect(() => {
    try {
      localStorage.setItem("vtse_chat_history", JSON.stringify(messages.slice(-20)));
    } catch {}
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Msg = { role: "user", content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          cartItems: useCart.getState().items,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.reply, chips: data.chips || [] },
      ]);
    } catch (e) {
      clearTimeout(timeout);
      // Check if it was a timeout (AbortError)
      const isTimeout = (e as Error).name === "AbortError";
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: isTimeout
            ? `માફ કરશો, જવાબમાં થોડો સમય લાગી રહ્યો છે. 😅 કૃપા કરીને ફરી પ્રયત્ન કરો અથવા સીધો સંપર્ક કરો: 📞 ${VTSE.phone}`
            : `I'm here to help! 😊 Could you rephrase your question? Or contact us directly at 📞 ${VTSE.phone} / WhatsApp ${VTSE.whatsapp}`,
          chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleChip = (chip: { label: string; productId?: string }) => {
    if (chip.productId) {
      window.open(`/product/${chip.productId}`, "_blank");
    } else if (chip.label === "Open WhatsApp") {
      window.open(VTSE.whatsapp, "_blank");
    } else {
      send(chip.label);
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-teal-600 to-teal-700 text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center group"
        aria-label="Open AI chat"
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
              <X className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
              <MessageCircle className="w-6 h-6" />
            </motion.div>
          )}
        </AnimatePresence>
        {!open && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 border-2 border-white animate-pulse" />
        )}
      </button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-96 h-[min(600px,75vh)] bg-card/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-teal-gradient p-4 flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-400 border-2 border-teal-700" />
              </div>
              <div>
                <div className="font-semibold text-white text-sm flex items-center gap-1.5">
                  VTSE AI Assistant <Sparkles className="w-3 h-3 text-amber-300" />
                </div>
                <div className="text-teal-100 text-[11px]">Online • Multi-language support</div>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} data-lenis-prevent className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 chat-panel">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    m.role === "user" ? "bg-amber-500" : "bg-teal-600"
                  }`}>
                    {m.role === "user" ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
                  </div>
                  <div className={`max-w-[75%] ${m.role === "user" ? "items-end" : "items-start"} flex flex-col gap-2`}>
                    <div className={`px-3.5 py-2.5 rounded-2xl text-sm ${
                      m.role === "user"
                        ? "bg-amber-500 text-white rounded-tr-sm"
                        : "bg-white border border-border text-slate-700 rounded-tl-sm"
                    }`}>
                      <div className="whitespace-pre-wrap leading-relaxed">
                        {m.content.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
                          part.startsWith("**") && part.endsWith("**") ? (
                            <strong key={idx} className="font-bold">{part.slice(2, -2)}</strong>
                          ) : (
                            <span key={idx}>{part}</span>
                          )
                        )}
                      </div>
                    </div>
                    {m.chips && m.chips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {m.chips.map((chip, j) => (
                          <button
                            key={j}
                            onClick={() => handleChip(chip)}
                            className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-[11px] font-medium hover:bg-teal-100 transition-colors border border-teal-200"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-2">
                  <div className="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl bg-white border border-border">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-3 border-t border-border bg-card">
              <form
                onSubmit={(e) => { e.preventDefault(); send(input); }}
                className="flex gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about our machines..."
                  className="flex-1 px-3.5 py-2.5 rounded-full border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center hover:bg-teal-700 disabled:opacity-50 transition-colors shrink-0"
                  aria-label="Send"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
              <p className="text-[10px] text-slate-400 text-center mt-1.5">
                Powered by VTSE AI • For inquiries call {VTSE.phone}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
