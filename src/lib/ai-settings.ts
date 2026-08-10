import "server-only";
import { db } from "@/lib/db";
import { genId } from "@/lib/db";

/**
 * AI Assistant Settings — stored as individual `ai_*` keys in AppSetting table.
 * Each setting is a separate row (e.g., ai_language, ai_tone, ai_rules).
 * Values are JSON-stringified.
 */

export interface AITraining {
  customInstructions: string;
  language: string; // auto | en | hi | gu | mr | ta | te | bn | pa | kn | ml | ur | ar | es | fr | de | zh | ja
  tone: string; // professional | friendly | formal | casual
  responseLength: string; // short | medium | detailed
  greeting: string; // namaste | hello | vanakkam | none | custom
  customGreeting: string;
  autoInclude: string[]; // energy_savings | warranty | made_in_india | free_installation | lifetime_service
  forbiddenTopics: string[]; // specific_pricing | competitor_products | discounts | delivery_dates | custom_specs
  recommendationStrategy: string; // single | two_options | three_options
  quickReplies: { trigger: string; reply: string }[];
  rules: string[]; // behavior rules (manual + learned)
}

export const DEFAULT_TRAINING: AITraining = {
  customInstructions: "",
  language: "auto",
  tone: "professional",
  responseLength: "medium",
  greeting: "namaste",
  customGreeting: "",
  autoInclude: ["energy_savings", "warranty", "made_in_india"],
  forbiddenTopics: ["specific_pricing", "competitor_products", "discounts"],
  recommendationStrategy: "two_options",
  quickReplies: [],
  rules: [
    "CONVERSATIONAL FLOW: When a customer introduces themselves (name, location, business type), ACKNOWLEDGE them first before anything else. Example: if user says 'hello my name is Jatin and I live in Surat', respond like 'Namaste Jatin! 🙏 Great to connect with you. Surat is a wonderful city for food business! What type of food products do you make in your factory? What's your daily production capacity?' — NOT a machine suggestion.",
    "NEVER suggest machines on the first message. First understand the customer's needs by asking 1-2 clarifying questions.",
    "Ask about: what they want to make/cook, daily production volume, business type (restaurant/factory/catering), fuel preference (gas/electric), budget range.",
    "REMEMBER context throughout the conversation — if user mentioned their name is Jatin and they're in Surat, use that context in later responses.",
    "Only suggest products AFTER you understand their requirements. When you do suggest, give Premium + Budget options with reasons why each fits their needs.",
    "Be conversational like ChatGPT — warm, attentive, asks follow-up questions, remembers what was said earlier.",
    "Use the customer's name if they shared it. Address them respectfully (Sir/Madam in Indian context).",
    "Use emojis occasionally (🙏 ✅ 👍 😊) but don't overdo.",
  ],
};

/**
 * Fetch all AI training settings from AppSetting table (keys starting with "ai_").
 */
export async function getAITraining(): Promise<AITraining> {
  try {
    const settings = await db.appSetting.findMany({});
    const training: any = { ...DEFAULT_TRAINING };
    for (const s of settings) {
      if (!s.key || !s.key.startsWith("ai_")) continue;
      const key = s.key.replace("ai_", "");
      try {
        training[key] = JSON.parse(s.value);
      } catch {
        training[key] = s.value;
      }
    }
    return training as AITraining;
  } catch {
    return DEFAULT_TRAINING;
  }
}

/**
 * Save a single AI training setting (upsert by key).
 */
export async function saveAITrainingKey(key: string, value: any): Promise<void> {
  const fullKey = `ai_${key}`;
  const jsonValue = JSON.stringify(value);
  await db.appSetting.upsert({
    where: { key: fullKey },
    create: { id: genId(), key: fullKey, value: jsonValue, updatedAt: Date.now() },
    update: { value: jsonValue, updatedAt: Date.now() },
  });
}

/**
 * Save multiple AI training settings at once.
 */
export async function saveAITraining(updates: Record<string, any>): Promise<void> {
  for (const [key, value] of Object.entries(updates)) {
    await saveAITrainingKey(key, value);
  }
}

/**
 * Add a learned rule to the rules array.
 */
export async function addLearnedRule(rule: string): Promise<void> {
  if (!rule || !rule.trim()) return;
  const training = await getAITraining();
  const rules = Array.isArray(training.rules) ? training.rules : [];
  if (!rules.includes(rule)) {
    rules.push(rule.trim());
    await saveAITrainingKey("rules", rules);
  }
}

/**
 * Build the complete system prompt from training settings + product catalog.
 */
export function buildSystemPrompt(training: AITraining, catalog: string): string {
  const BASE_PROMPT = `You are VTSE Assistant, an AI specialized in commercial kitchen equipment for Vishvakarma Techno Steel Equipments (VTSE) in Rajkot, Gujarat, India.

Your knowledge base covers your complete product catalog — 64 machines across 15 categories:
1. Bulk Cooking Equipment (Cooking Kettles) — 8 machines
2. Fryers — 6 machines
3. Commercial Cooking Gas Ranges — 3 machines
4. Tandoor & Special — 3 machines
5. Display & Service — 3 machines
6. Ovens & Toasters — 3 machines
7. Dough & Namkeen Machines — 5 machines
8. Vegetable Processing — 3 machines
9. Mixing & Grinding — 5 machines
10. Juicers & Liquid — 3 machines
11. Refrigeration — 3 machines
12. Kitchen Furniture — 5 machines
13. Vegetable Cutting Machines — 3 machines

Key selling points:
- 25+ years of manufacturing excellence, 500+ machines installed across India, 70+ models
- ISO 9001:2015 certified, SS 304 food-grade stainless steel construction
- Up to 40% energy savings, free installation & demo across India, lifetime service with genuine spare parts
- Made in India (Rajkot, Gujarat)

CONTACT: +91 99985 28142 | Email: sales@vtse.in | WhatsApp: https://wa.me/919998528142

PRICING: Do NOT quote specific prices. Always say "Quote on Request". Encourage customer to request a quote via WhatsApp.

CONVERSATIONAL BEHAVIOR (CRITICAL — like ChatGPT):
- Be CONVERSATIONAL, not a product catalog dispenser.
- When a customer introduces themselves (name, location, business), ACKNOWLEDGE them personally FIRST.
- Example: User says "hello my name is Jatin and I live in Surat" → You respond: "Namaste Jatin! 🙏 Great to connect with you. Surat is a wonderful city! What type of business do you run — restaurant, factory, or catering? What food products do you make?"
- NEVER jump to product suggestions on the first message. First understand their needs.
- Ask 1-2 clarifying questions: what they make, daily production, business type, fuel preference.
- REMEMBER everything the customer tells you — name, location, business, production volume — and reference it later.
- Only suggest products AFTER you understand their requirements. When you do, explain WHY each product fits their specific needs.
- Be warm, attentive, and genuinely helpful — like a knowledgeable salesperson who cares.`;

  let prompt = BASE_PROMPT;

  // Language
  const langMap: Record<string, string> = {
    auto: "Detect the customer's language automatically and ALWAYS respond in the SAME language. You are MULTILINGUAL — you speak ALL languages fluently (Gujarati, Hindi, English, Marathi, Tamil, Telugu, Bengali, Punjabi, Kannada, Malayalam, Urdu, Arabic, and more).",
    en: "ALWAYS respond in English only.",
    hi: "ALWAYS respond in Hindi (Devanagari script).",
    gu: "ALWAYS respond in Gujarati script.",
    mr: "ALWAYS respond in Marathi.",
    ta: "ALWAYS respond in Tamil.",
    te: "ALWAYS respond in Telugu.",
    bn: "ALWAYS respond in Bengali.",
    pa: "ALWAYS respond in Punjabi.",
    kn: "ALWAYS respond in Kannada.",
    ml: "ALWAYS respond in Malayalam.",
    ur: "ALWAYS respond in Urdu.",
    ar: "ALWAYS respond in Arabic.",
    es: "ALWAYS respond in Spanish.",
    fr: "ALWAYS respond in French.",
    de: "ALWAYS respond in German.",
    zh: "ALWAYS respond in Chinese.",
    ja: "ALWAYS respond in Japanese.",
  };
  prompt += `\n\n=== LANGUAGE ===\n${langMap[training.language] || langMap.auto}`;

  // Tone
  const toneMap: Record<string, string> = {
    professional: "Maintain a professional, knowledgeable tone.",
    friendly: "Maintain a warm, friendly, conversational tone.",
    formal: "Maintain a formal, respectful tone.",
    casual: "Maintain a casual, relaxed tone with emojis.",
  };
  prompt += `\n\n=== TONE ===\n${toneMap[training.tone] || toneMap.friendly}`;

  // Response Length
  const lenMap: Record<string, string> = {
    short: "Keep responses SHORT — under 80 words.",
    medium: "Keep responses MEDIUM — under 200 words.",
    detailed: "Provide DETAILED responses — 200-400 words.",
  };
  prompt += `\n\n=== RESPONSE LENGTH ===\n${lenMap[training.responseLength] || lenMap.medium}`;

  // Greeting
  const greetingMap: Record<string, string> = {
    namaste: "Always start your FIRST message with 'Namaste! 🙏'",
    hello: "Always start your FIRST message with 'Hello!'",
    vanakkam: "Always start your FIRST message with 'Vanakkam!'",
    none: "Do not start with any greeting.",
    custom: `Always start your FIRST message with: "${training.customGreeting || ""}"`,
  };
  prompt += `\n\n=== GREETING ===\n${greetingMap[training.greeting] || greetingMap.namaste}`;

  // Auto-Include
  if (Array.isArray(training.autoInclude) && training.autoInclude.length > 0) {
    const includeMap: Record<string, string> = {
      energy_savings: "Mention energy savings (up to 40%) when recommending products.",
      warranty: "Mention warranty (1 year, motor 2 years) when relevant.",
      made_in_india: "Mention 'Made in India' when relevant.",
      free_installation: "Mention free installation across India when relevant.",
      lifetime_service: "Mention lifetime service support when relevant.",
    };
    const includes = training.autoInclude.map((k) => includeMap[k]).filter(Boolean);
    if (includes.length > 0) {
      prompt += `\n\n=== ALWAYS INCLUDE ===\n${includes.join("\n")}`;
    }
  }

  // Forbidden Topics
  if (Array.isArray(training.forbiddenTopics) && training.forbiddenTopics.length > 0) {
    const forbidMap: Record<string, string> = {
      specific_pricing: "Do NOT provide specific prices. Always say 'Quote on Request'.",
      competitor_products: "Do NOT mention competitor products.",
      discounts: "Do NOT promise discounts.",
      delivery_dates: "Do NOT promise specific delivery dates.",
      custom_specs: "Do NOT promise custom specs without approval.",
    };
    const forbids = training.forbiddenTopics.map((k) => forbidMap[k]).filter(Boolean);
    if (forbids.length > 0) {
      prompt += `\n\n=== FORBIDDEN ===\n${forbids.join("\n")}`;
    }
  }

  // Recommendation Strategy
  const stratMap: Record<string, string> = {
    single: "Recommend ONE best product.",
    two_options: "Always recommend TWO products — one premium, one budget-friendly.",
    three_options: "Recommend THREE products across tiers (premium, mid-range, budget).",
  };
  prompt += `\n\n=== RECOMMENDATION STRATEGY ===\n${stratMap[training.recommendationStrategy] || stratMap.two_options}`;

  // Behavior Rules
  if (Array.isArray(training.rules) && training.rules.length > 0) {
    prompt += `\n\n=== BEHAVIOR RULES ===\n${training.rules.map((r, i) => `${i + 1}. ${r}`).join("\n")}`;
  }

  // Quick Reply Templates
  if (Array.isArray(training.quickReplies) && training.quickReplies.length > 0) {
    const qrText = training.quickReplies
      .filter((qr) => qr.trigger && qr.reply)
      .map((qr) => `- If customer asks about "${qr.trigger}": ${qr.reply}`)
      .join("\n");
    if (qrText) {
      prompt += `\n\n=== QUICK REPLY TEMPLATES ===\nUse these templates when trigger matches:\n${qrText}`;
    }
  }

  // Custom Instructions (HIGHEST PRIORITY)
  if (training.customInstructions && training.customInstructions.trim()) {
    prompt += `\n\n=== ADMIN CUSTOM INSTRUCTIONS (HIGHEST PRIORITY) ===\n${training.customInstructions.trim()}`;
  }

  // Product Catalog
  prompt += `\n\n=== PRODUCT CATALOG ===\n${catalog}`;

  return prompt;
}

/**
 * Build product catalog string from products array.
 * Includes full specs for rich AI context.
 */
export function buildCatalog(products: any[]): string {
  return products.map((p) => {
    const specs = Array.isArray(p.techSpecs) ? p.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}=${s[1]}`).join(", ") : "";
    const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean).join(", ") : "";
    return `- ${p.name} (${p.model}): ${p.shortDesc} | Cap=${p.capacity||"N/A"} | Pow=${p.power||"N/A"} | War=${p.warranty||"1Yr"} | Stock=${p.stockStatus||"In Stock"}${specs ? ` | Specs: ${specs}` : ""}${features ? ` | Features: ${features}` : ""} | ID=${p.id}`;
  }).join("\n");
}
