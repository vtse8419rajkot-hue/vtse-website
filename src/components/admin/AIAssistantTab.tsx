"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import {
  Bot, User, Send, Loader2, Sparkles, Settings, MessageSquare,
  Trash2, Plus, Save, X, Check, Cpu, Eye, RefreshCw, BookOpen,
} from "lucide-react";

// ---------- helpers ----------
async function api(path: string, opts?: RequestInit) {
  const res = await fetch(path, { ...opts, credentials: "same-origin" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Request failed");
  }
  return res.json();
}

function useFetch<T>(path: string, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(path, { credentials: "same-origin" });
      if (res.ok) setData(await res.json());
    } catch {}
    setLoading(false);
  }, [path]);
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(path, { credentials: "same-origin" });
        if (res.ok && active) setData(await res.json());
      } catch {}
      if (active) setLoading(false);
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  return { data, loading, reload, setData };
}

// ---------- types ----------
interface AISettings {
  customInstructions: string;
  responseLanguage: string;
  tone: string;
  responseLength: string;
  greetingStyle: string;
  autoInclude: {
    energy_savings: boolean;
    warranty: boolean;
    made_in_india: boolean;
    free_installation: boolean;
    lifetime_service: boolean;
  };
  forbiddenTopics: string[];
  recommendationStrategy: string;
  behaviorRules: string[];
  quickReplies: { trigger: string; reply: string }[];
}

interface Rule { id: string; rule: string; source: string; active: number; createdAt: number; }

const DEFAULT_SETTINGS: AISettings = {
  customInstructions: "",
  responseLanguage: "auto",
  tone: "friendly",
  responseLength: "medium",
  greetingStyle: "namaste",
  autoInclude: { energy_savings: true, warranty: true, made_in_india: true, free_installation: true, lifetime_service: true },
  forbiddenTopics: ["specific_pricing", "competitor_products"],
  recommendationStrategy: "two_options",
  behaviorRules: [],
  quickReplies: [],
};

// ---------- Main Component ----------
export default function AIAssistantTab() {
  const [subTab, setSubTab] = useState<"config" | "train" | "rules">("train");
  const { data, loading, reload } = useFetch<{ settings: AISettings; rules: Rule[] }>("/api/admin/ai-training");
  const [settings, setSettings] = useState<AISettings>(DEFAULT_SETTINGS);
  const [rules, setRules] = useState<Rule[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);

  // Sync fetched data into local state (deferred to avoid setState-in-effect)
  useEffect(() => {
    if (!data) return;
    const t = setTimeout(() => {
      if (data.settings) setSettings(data.settings);
      if (data.rules) setRules(data.rules);
    }, 0);
    return () => clearTimeout(t);
  }, [data]);

  const saveSettings = async () => {
    setSavingSettings(true);
    try {
      await api("/api/admin/ai-training", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      toast.success("✅ AI settings saved!");
      reload();
    } catch (e) { toast.error("Save failed: " + (e as Error).message); }
    setSavingSettings(false);
  };

  const deleteRule = async (id: string) => {
    if (!confirm("Delete this learned rule?")) return;
    try {
      await api(`/api/admin/ai-training?id=${id}`, { method: "DELETE" });
      toast.success("Rule deleted");
      reload();
    } catch (e) { toast.error("Delete failed: " + (e as Error).message); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button onClick={() => setSubTab("train")} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${subTab === "train" ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
          <MessageSquare size={14} className="inline mr-1.5" /> Train AI
        </button>
        <button onClick={() => setSubTab("config")} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${subTab === "config" ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
          <Settings size={14} className="inline mr-1.5" /> Configuration
        </button>
        <button onClick={() => setSubTab("rules")} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${subTab === "rules" ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
          <BookOpen size={14} className="inline mr-1.5" /> Learned Rules ({rules.length})
        </button>
      </div>

      {subTab === "train" && <TrainingChat settings={settings} rules={rules} onRuleAdded={reload} />}
      {subTab === "config" && <ConfigPanel settings={settings} setSettings={setSettings} onSave={saveSettings} saving={savingSettings} />}
      {subTab === "rules" && <RulesList rules={rules} onDelete={deleteRule} />}
    </div>
  );
}

// ---------- Training Chat (WhatsApp-style) ----------
function TrainingChat({ settings, rules, onRuleAdded }: { settings: AISettings; rules: Rule[]; onRuleAdded: () => void }) {
  const [mode, setMode] = useState<"train" | "test">("train");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string; extractedRule?: string | null }[]>([
    { role: "assistant", content: "Namaste! 🙏 I'm your VTSE AI Assistant in training mode. Chat with me like a customer would. Give me feedback like 'always mention warranty' and I'll learn automatically! ✅" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user" as const, content: input };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const data = await api("/api/admin/ai-training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, message: userMsg.content, history: messages.slice(-10) }),
      });
      setMessages((m) => [...m, { role: "assistant", content: data.reply, extractedRule: data.extractedRule }]);
      if (data.extractedRule) {
        toast.success(`✅ Learned: ${data.extractedRule}`, { duration: 5000 });
        onRuleAdded();
      }
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: "Sorry, I couldn't process that. 😅" }]);
      toast.error("Chat failed: " + (e as Error).message);
    }
    setLoading(false);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      {/* Chat panel */}
      <div className="lg:col-span-2">
        <div className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col" style={{ height: "70vh" }}>
          {/* Header */}
          <div className="bg-teal-gradient p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-semibold text-white text-sm flex items-center gap-1.5">
                  VTSE AI Assistant <Sparkles className="w-3 h-3 text-amber-300" />
                </div>
                <div className="text-teal-100 text-[11px]">Training Mode • GLM-4 powered</div>
              </div>
            </div>
            {/* Mode toggle */}
            <div className="flex bg-white/20 rounded-lg p-0.5">
              <button
                onClick={() => setMode("train")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition ${mode === "train" ? "bg-white text-teal-700" : "text-white"}`}
              >
                Train AI
              </button>
              <button
                onClick={() => setMode("test")}
                className={`px-3 py-1 rounded-md text-xs font-medium transition ${mode === "test" ? "bg-white text-teal-700" : "text-white"}`}
              >
                Test as Customer
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50" style={{ scrollbarWidth: "thin" }}>
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.role === "user" ? "bg-amber-500" : "bg-teal-600"}`}>
                  {m.role === "user" ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-white" />}
                </div>
                <div className={`max-w-[75%] flex flex-col gap-1.5`}>
                  <div className={`px-3.5 py-2.5 rounded-2xl text-sm ${m.role === "user" ? "bg-amber-500 text-white rounded-tr-sm" : "bg-white border border-border text-slate-700 rounded-tl-sm"}`}>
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
                  {m.extractedRule && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-700 text-[11px] font-medium border border-green-200">
                      <Check size={11} /> Learned: {m.extractedRule}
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
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder={mode === "train" ? "Type feedback (e.g., 'always mention warranty') or chat..." : "Ask as a customer would..."}
                className="flex-1 px-3.5 py-2.5 rounded-full border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
              <button
                onClick={send}
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center hover:bg-teal-700 disabled:opacity-50 transition-colors shrink-0"
                aria-label="Send"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
            {mode === "train" && (
              <p className="text-[10px] text-slate-400 mt-1.5 px-2">
                💡 Tip: Use feedback keywords like "always", "never", "remember" to teach the AI. It auto-extracts rules.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar — learned rules + tips */}
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <BookOpen size={14} className="text-teal-600" /> Learned Rules ({rules.length})
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {rules.length === 0 && <p className="text-xs text-slate-400 italic">No rules learned yet. Start training!</p>}
            {rules.map((r) => (
              <div key={r.id} className="p-2 rounded-lg bg-green-50 border border-green-200 text-xs text-green-800 flex items-start gap-2">
                <Check size={12} className="mt-0.5 shrink-0" />
                <span className="flex-1">{r.rule}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-2">
            <Sparkles size={14} className="text-amber-500" /> Training Tips
          </h3>
          <ul className="text-xs text-slate-600 space-y-1.5">
            <li>• Use <strong>Train AI</strong> mode to teach behavior</li>
            <li>• Use <strong>Test as Customer</strong> to verify</li>
            <li>• Start feedback with: always, never, remember</li>
            <li>• Examples: "Always mention SS 304", "Never quote prices"</li>
            <li>• Rules auto-save and apply to customer chat</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// ---------- Configuration Panel ----------
function ConfigPanel({ settings, setSettings, onSave, saving }: {
  settings: AISettings;
  setSettings: (s: AISettings) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const update = (patch: Partial<AISettings>) => setSettings({ ...settings, ...patch });
  const updateAutoInclude = (key: keyof AISettings["autoInclude"], val: boolean) =>
    setSettings({ ...settings, autoInclude: { ...settings.autoInclude, [key]: val } });

  const toggleForbidden = (topic: string) => {
    const has = settings.forbiddenTopics.includes(topic);
    update({ forbiddenTopics: has ? settings.forbiddenTopics.filter((t) => t !== topic) : [...settings.forbiddenTopics, topic] });
  };

  const addRule = () => update({ behaviorRules: [...settings.behaviorRules, ""] });
  const updateRule = (i: number, val: string) => {
    const rules = [...settings.behaviorRules];
    rules[i] = val;
    update({ behaviorRules: rules });
  };
  const removeRule = (i: number) => update({ behaviorRules: settings.behaviorRules.filter((_, j) => j !== i) });

  const addQuickReply = () => update({ quickReplies: [...settings.quickReplies, { trigger: "", reply: "" }] });
  const updateQuickReply = (i: number, field: "trigger" | "reply", val: string) => {
    const qr = [...settings.quickReplies];
    qr[i] = { ...qr[i], [field]: val };
    update({ quickReplies: qr });
  };
  const removeQuickReply = (i: number) => update({ quickReplies: settings.quickReplies.filter((_, j) => j !== i) });

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Save button (sticky) */}
      <div className="sticky top-0 z-10 bg-slate-100/90 backdrop-blur py-3 px-4 rounded-xl border border-border flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">AI Assistant Configuration</h3>
        <button onClick={onSave} disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={14} />} Save Settings
        </button>
      </div>

      {/* Custom Instructions */}
      <Card>
        <Label>Custom Instructions (Highest Priority)</Label>
        <p className="text-[11px] text-slate-500 mb-2">Free-form text. Override all other settings if conflict. E.g., "Always greet with 'Namaste' and ask about daily production volume first."</p>
        <textarea
          value={settings.customInstructions}
          onChange={(e) => update({ customInstructions: e.target.value })}
          rows={4}
          placeholder="Enter custom instructions for the AI..."
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
        />
      </Card>

      {/* Language + Tone + Length */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <Label>Response Language</Label>
          <select value={settings.responseLanguage} onChange={(e) => update({ responseLanguage: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="auto">Auto-detect (recommended)</option>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="gu">Gujarati</option>
            <option value="mr">Marathi</option>
            <option value="ta">Tamil</option>
            <option value="te">Telugu</option>
            <option value="bn">Bengali</option>
            <option value="pa">Punjabi</option>
            <option value="kn">Kannada</option>
            <option value="ml">Malayalam</option>
            <option value="ur">Urdu</option>
            <option value="ar">Arabic</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
            <option value="zh">Chinese</option>
            <option value="ja">Japanese</option>
          </select>
        </Card>
        <Card>
          <Label>Tone</Label>
          <select value={settings.tone} onChange={(e) => update({ tone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="professional">Professional</option>
            <option value="friendly">Friendly (recommended)</option>
            <option value="formal">Formal</option>
            <option value="casual">Casual</option>
          </select>
        </Card>
        <Card>
          <Label>Response Length</Label>
          <select value={settings.responseLength} onChange={(e) => update({ responseLength: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="short">Short (1-3 sentences)</option>
            <option value="medium">Medium (2-5 sentences)</option>
            <option value="detailed">Detailed (4-8 sentences)</option>
          </select>
        </Card>
      </div>

      {/* Greeting + Strategy */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card>
          <Label>Greeting Style</Label>
          <select value={settings.greetingStyle} onChange={(e) => update({ greetingStyle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="namaste">Namaste 🙏 (recommended)</option>
            <option value="hello">Hello</option>
            <option value="vanakkam">Vanakkam 🙏</option>
            <option value="none">No greeting</option>
            <option value="custom">Custom (use instructions)</option>
          </select>
        </Card>
        <Card>
          <Label>Recommendation Strategy</Label>
          <select value={settings.recommendationStrategy} onChange={(e) => update({ recommendationStrategy: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="single">Single best product</option>
            <option value="two_options">Two options (Premium + Budget)</option>
            <option value="three_options">Three options (Premium + Mid + Budget)</option>
          </select>
        </Card>
      </div>

      {/* Auto-Include Flags */}
      <Card>
        <Label>Auto-Include Highlights</Label>
        <p className="text-[11px] text-slate-500 mb-3">Automatically mention these when recommending products</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {[
            { key: "energy_savings" as const, label: "⚡ Energy Savings (up to 40%)" },
            { key: "warranty" as const, label: "🛡️ Warranty (1yr motor, 2yr gearbox)" },
            { key: "made_in_india" as const, label: "🇮🇳 Made in India" },
            { key: "free_installation" as const, label: "🔧 Free Installation" },
            { key: "lifetime_service" as const, label: "♾️ Lifetime Service Support" },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input type="checkbox" checked={settings.autoInclude[key]} onChange={(e) => updateAutoInclude(key, e.target.checked)} />
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* Forbidden Topics */}
      <Card>
        <Label>Forbidden Topics</Label>
        <p className="text-[11px] text-slate-500 mb-3">AI will refuse to discuss these topics</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {[
            { key: "specific_pricing", label: "💰 Specific Pricing (always 'Quote on Request')" },
            { key: "competitor_products", label: "🏷️ Competitor Products" },
            { key: "discounts", label: "🏷️ Discounts" },
            { key: "delivery_dates", label: "📅 Specific Delivery Dates" },
            { key: "custom_specs", label: "📐 Custom Specs (not in catalog)" },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input type="checkbox" checked={settings.forbiddenTopics.includes(key)} onChange={() => toggleForbidden(key)} />
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* Behavior Rules */}
      <Card>
        <div className="flex items-center justify-between mb-2">
          <Label>Behavior Rules</Label>
          <button onClick={addRule} className="text-xs px-2 py-1 rounded bg-teal-50 text-teal-700 font-medium hover:bg-teal-100 inline-flex items-center gap-1">
            <Plus size={12} /> Add Rule
          </button>
        </div>
        <p className="text-[11px] text-slate-500 mb-3">Custom rules the AI must follow</p>
        <div className="space-y-2">
          {settings.behaviorRules.map((rule, i) => (
            <div key={i} className="flex gap-2">
              <input value={rule} onChange={(e) => updateRule(i, e.target.value)} placeholder="e.g., Always ask about daily production volume" className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
              <button onClick={() => removeRule(i)} className="px-2 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
          ))}
          {settings.behaviorRules.length === 0 && <p className="text-xs text-slate-400 italic">No custom rules. Click "Add Rule" to create one.</p>}
        </div>
      </Card>

      {/* Quick Reply Templates */}
      <Card>
        <div className="flex items-center justify-between mb-2">
          <Label>Quick Reply Templates</Label>
          <button onClick={addQuickReply} className="text-xs px-2 py-1 rounded bg-teal-50 text-teal-700 font-medium hover:bg-teal-100 inline-flex items-center gap-1">
            <Plus size={12} /> Add Template
          </button>
        </div>
        <p className="text-[11px] text-slate-500 mb-3">Trigger → Reply pairs. AI uses these as base and adapts naturally.</p>
        <div className="space-y-3">
          {settings.quickReplies.map((qr, i) => (
            <div key={i} className="p-3 rounded-lg border border-slate-200 space-y-2">
              <div className="flex gap-2">
                <input value={qr.trigger} onChange={(e) => updateQuickReply(i, "trigger", e.target.value)} placeholder="Trigger (e.g., 'price', 'cost')" className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
                <button onClick={() => removeQuickReply(i)} className="px-2 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
              </div>
              <textarea value={qr.reply} onChange={(e) => updateQuickReply(i, "reply", e.target.value)} rows={2} placeholder="Reply text..." className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            </div>
          ))}
          {settings.quickReplies.length === 0 && <p className="text-xs text-slate-400 italic">No quick replies. Click "Add Template" to create one.</p>}
        </div>
      </Card>

      {/* Save button bottom */}
      <div className="flex justify-end pb-4">
        <button onClick={onSave} disabled={saving} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={14} />} Save All Settings
        </button>
      </div>
    </div>
  );
}

// ---------- Rules List ----------
function RulesList({ rules, onDelete }: { rules: Rule[]; onDelete: (id: string) => void }) {
  return (
    <div className="space-y-3 max-w-3xl">
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <BookOpen size={14} className="text-teal-600" /> Learned Rules ({rules.length})
          </h3>
        </div>
        <p className="text-[11px] text-slate-500 mb-4">Rules auto-extracted from admin training feedback. These are applied to customer chat automatically.</p>
        <div className="space-y-2">
          {rules.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No rules learned yet.</p>
              <p className="text-xs mt-1">Go to "Train AI" tab and give feedback to teach the AI.</p>
            </div>
          )}
          {rules.map((r) => (
            <div key={r.id} className="p-3 rounded-lg bg-green-50 border border-green-200 flex items-start gap-3">
              <Check size={16} className="text-green-600 mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="text-sm text-green-900">{r.rule}</p>
                <p className="text-[10px] text-green-600 mt-1">Source: {r.source || "admin_training"}</p>
              </div>
              <button onClick={() => onDelete(r.id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ---------- UI helpers ----------
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-border bg-card p-4 ${className}`}>{children}</div>;
}
function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-slate-600 mb-1">{children}</label>;
}
