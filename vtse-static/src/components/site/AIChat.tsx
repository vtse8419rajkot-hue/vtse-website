"use client";
import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://vtse-api.vtse-rjt.workers.dev";

interface Msg { role: string; content: string; }
interface Chip { label: string; }

export default function AIChat() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Namaste! 🙏 I'm VTSE AI Assistant. How can I help you find the right commercial kitchen equipment today?" },
  ]);
  const [input, setInput] = useState("");
  const [chips, setChips] = useState<Chip[]>([
    { label: "Show cooking kettles" },
    { label: "Show fryers" },
    { label: "Show namkeen machines" },
    { label: "Get quote on WhatsApp" },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    const userMsg: Msg = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setChips([]);

    try {
      const res = await fetch(`${API_URL}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, userMsg] }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply || "I couldn't process that. Please try again." }]);
      if (data.chips && data.chips.length > 0) {
        setChips(data.chips);
      } else {
        setChips([{ label: "Show all products" }, { label: "Get quote on WhatsApp" }]);
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Sorry, I'm having trouble connecting. Please try again or call us at +91 99985 28142." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating button — positioned above the search button to avoid overlap */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-24 right-5 z-[100] flex items-center gap-2 rounded-full bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-xl hover:scale-105 transition-transform pl-4 pr-5 h-14 group"
        aria-label="Chat with AI"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} className="animate-pulse" />}
        {!open && (
          <span className="font-semibold text-sm whitespace-nowrap">Chat with AI</span>
        )}
      </button>

      {/* Chat window — positioned below the button */}
      {open && (
        <div className="fixed bottom-44 right-5 z-[100] w-[calc(100vw-2.5rem)] sm:w-96 h-[500px] max-h-[70vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-teal-700 to-teal-900 p-4 text-white">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                <MessageCircle size={16} />
              </div>
              <div>
                <h3 className="font-bold text-sm">VTSE AI Assistant</h3>
                <p className="text-teal-100 text-[10px]">Online • Replies instantly</p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  msg.role === "user" ? "bg-teal-600 text-white rounded-br-sm" : "bg-white text-slate-700 border border-slate-200 rounded-bl-sm"
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-3 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                </div>
              </div>
            )}
            {/* Chips */}
            {chips.length > 0 && !loading && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {chips.map((chip, i) => (
                  <button key={i} onClick={() => sendMessage(chip.label)} className="text-xs px-2.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-700 hover:bg-teal-100 transition-colors">
                    {chip.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-slate-200 bg-white">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
                placeholder="Type your message..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
              <button onClick={() => sendMessage(input)} disabled={loading || !input.trim()} className="p-2.5 rounded-xl bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50 transition-colors">
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
