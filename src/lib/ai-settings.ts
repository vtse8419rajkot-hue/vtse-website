import "server-only";
import { db } from "@/lib/db";
import { genId } from "@/lib/db";

/**
 * AI Assistant Settings — stored as key-value pairs in AppSetting table.
 * Defaults are used when no setting is found.
 */

export interface AISettings {
  customInstructions: string;
  responseLanguage: string; // auto | en | hi | gu | mr | ta | te | bn | pa | kn | ml | ur | ar | es | fr | de | zh | ja
  tone: string; // professional | friendly | formal | casual
  responseLength: string; // short | medium | detailed
  greetingStyle: string; // namaste | hello | vanakkam | none | custom
  autoInclude: {
    energy_savings: boolean;
    warranty: boolean;
    made_in_india: boolean;
    free_installation: boolean;
    lifetime_service: boolean;
  };
  forbiddenTopics: string[]; // specific_pricing | competitor_products | discounts | delivery_dates | custom_specs
  recommendationStrategy: string; // single | two_options | three_options
  behaviorRules: string[]; // custom rules learned or manual
  quickReplies: { trigger: string; reply: string }[];
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  customInstructions: "",
  responseLanguage: "auto",
  tone: "friendly",
  responseLength: "medium",
  greetingStyle: "namaste",
  autoInclude: {
    energy_savings: true,
    warranty: true,
    made_in_india: true,
    free_installation: true,
    lifetime_service: true,
  },
  forbiddenTopics: ["specific_pricing", "competitor_products"],
  recommendationStrategy: "two_options",
  behaviorRules: [
    "Always ask clarifying questions before recommending",
    "Use emojis occasionally (🙏 ✅ 👍 😊) but don't overdo",
    "Be conversational, not robotic",
    "Give examples when recommending products",
  ],
  quickReplies: [],
};

const SETTING_KEY = "ai_assistant_settings";

export async function getAISettings(): Promise<AUISettings> {
  try {
    const row = await db.appSetting.findFirst({ where: { key: SETTING_KEY } });
    if (!row || !row.value) return DEFAULT_AI_SETTINGS;
    const parsed = JSON.parse(row.value);
    // Merge with defaults to ensure new fields are filled
    return {
      ...DEFAULT_AI_SETTINGS,
      ...parsed,
      autoInclude: { ...DEFAULT_AI_SETTINGS.autoInclude, ...(parsed.autoInclude || {}) },
      forbiddenTopics: Array.isArray(parsed.forbiddenTopics) ? parsed.forbiddenTopics : DEFAULT_AI_SETTINGS.forbiddenTopics,
      behaviorRules: Array.isArray(parsed.behaviorRules) ? parsed.behaviorRules : DEFAULT_AI_SETTINGS.behaviorRules,
      quickReplies: Array.isArray(parsed.quickReplies) ? parsed.quickReplies : DEFAULT_AI_SETTINGS.quickReplies,
    };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

// Fix typo in return type
type AUISettings = AISettings;

export async function saveAISettings(settings: AISettings): Promise<void> {
  const id = genId();
  const existing = await db.appSetting.findFirst({ where: { key: SETTING_KEY } });
  const value = JSON.stringify(settings);
  if (existing) {
    await db.appSetting.update({ where: { id: existing.id }, data: { value, updatedAt: Date.now() } });
  } else {
    await db.appSetting.create({ data: { id, key: SETTING_KEY, value, updatedAt: Date.now() } });
  }
}

/**
 * Get all active learned behavior rules (from admin training feedback).
 */
export async function getLearnedRules(): Promise<string[]> {
  try {
    const rules = await db.aiRule.findMany({ where: { active: true } });
    return rules.map((r: any) => r.rule).filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Save a new learned rule extracted from admin training feedback.
 */
export async function saveLearnedRule(rule: string, source: string = "admin_training"): Promise<void> {
  if (!rule || !rule.trim()) return;
  await db.aiRule.create({
    data: {
      id: genId(),
      rule: rule.trim(),
      source,
      active: 1,
      createdAt: Date.now(),
    },
  });
}

/**
 * Delete a learned rule by id.
 */
export async function deleteLearnedRule(id: string): Promise<void> {
  await db.aiRule.delete({ where: { id } });
}

/**
 * Build the complete system prompt for the AI from settings + product catalog + rules.
 */
export function buildSystemPrompt(opts: {
  settings: AISettings;
  catalog: string;
  learnedRules: string[];
  userLanguage: string;
  isCustomerChat: boolean;
}): string {
  const { settings, catalog, learnedRules, userLanguage, isCustomerChat } = opts;

  const languageDirective = settings.responseLanguage === "auto"
    ? `LANGUAGE: Detect the user's language and respond in the SAME language. The user appears to be writing in ${userLanguage}. You MUST respond in ${userLanguage}. If user types mixed languages, respond in the dominant language. Be natural — don't sound like a translation.`
    : `LANGUAGE: Always respond in ${settings.responseLanguage} regardless of what language the user uses.`;

  const toneDirective = {
    professional: "TONE: Professional, knowledgeable, and respectful. Use formal address (Sir/Madam).",
    friendly: "TONE: Warm, friendly, and approachable. Like a helpful salesperson. Use emojis naturally.",
    formal: "TONE: Formal and business-like. No emojis. Direct and professional.",
    casual: "TONE: Casual and relaxed. Like chatting with a friend. Use emojis freely.",
  }[settings.tone] || "TONE: Warm and friendly.";

  const lengthDirective = {
    short: "LENGTH: Keep responses SHORT — 1-3 sentences max.",
    medium: "LENGTH: Keep responses MEDIUM — 2-5 sentences. Use bullet points for multiple items.",
    detailed: "LENGTH: Be DETAILED — 4-8 sentences. Explain thoroughly with examples.",
  }[settings.responseLength] || "LENGTH: 2-5 sentences.";

  const greetingDirective = {
    namaste: "GREETING: Start conversations with 'Namaste! 🙏'",
    hello: "GREETING: Start conversations with 'Hello!'",
    vanakkam: "GREETING: Start conversations with 'Vanakkam! 🙏'",
    none: "GREETING: Don't use greetings — jump straight to helping.",
    custom: settings.customInstructions ? "GREETING: Use the custom greeting from instructions." : "GREETING: Start with a warm welcome.",
  }[settings.greetingStyle] || "GREETING: Start with Namaste! 🙏";

  const autoIncludeParts: string[] = [];
  if (settings.autoInclude.energy_savings) autoIncludeParts.push("up to 40% energy savings");
  if (settings.autoInclude.warranty) autoIncludeParts.push("1-year warranty (motor: 2 years)");
  if (settings.autoInclude.made_in_india) autoIncludeParts.push("Made in India");
  if (settings.autoInclude.free_installation) autoIncludeParts.push("free installation across India");
  if (settings.autoInclude.lifetime_service) autoIncludeParts.push("lifetime service support");
  const autoIncludeDirective = autoIncludeParts.length > 0
    ? `AUTO-INCLUDE: When recommending products, mention these highlights: ${autoIncludeParts.join(", ")}. Also mention SS 304 food-grade stainless steel construction.`
    : "AUTO-INCLUDE: Mention SS 304 food-grade stainless steel construction.";

  const forbiddenMap: Record<string, string> = {
    specific_pricing: "NEVER quote specific prices — always say 'Quote on Request' or 'Contact for pricing'",
    competitor_products: "NEVER mention or compare with competitor products",
    discounts: "NEVER offer discounts or mention discount percentages",
    delivery_dates: "NEVER promise specific delivery dates — say 'Contact for delivery timeline'",
    custom_specs: "NEVER invent specifications not in the product catalog",
  };
  const forbiddenDirective = settings.forbiddenTopics.length > 0
    ? `FORBIDDEN TOPICS:\n${settings.forbiddenTopics.map((t) => `- ${forbiddenMap[t] || t}`).join("\n")}`
    : "FORBIDDEN: Never quote specific prices.";

  const strategyDirective = {
    single: "RECOMMENDATION STRATEGY: Recommend ONE best product with full details.",
    two_options: "RECOMMENDATION STRATEGY: Recommend TWO products — one Premium (high-end) and one Budget-Friendly option. Use **bold** for product names.",
    three_options: "RECOMMENDATION STRATEGY: Recommend THREE products — Premium, Mid-range, and Budget options. Use **bold** for product names.",
  }[settings.recommendationStrategy] || "RECOMMENDATION STRATEGY: Recommend 2 products (Premium + Budget).";

  const allRules = [...settings.behaviorRules, ...learnedRules];
  const rulesDirective = allRules.length > 0
    ? `BEHAVIOR RULES (follow strictly):\n${allRules.map((r) => `- ${r}`).join("\n")}`
    : "BEHAVIOR RULES: Be helpful and honest.";

  const quickReplyDirective = settings.quickReplies.length > 0
    ? `QUICK REPLY TEMPLATES (if user's message matches a trigger, use the corresponding reply as a base, but adapt naturally):\n${settings.quickReplies.map((q) => `- Trigger: "${q.trigger}" → Reply: "${q.reply}"`).join("\n")}`
    : "";

  const customDirective = settings.customInstructions
    ? `CUSTOM INSTRUCTIONS (HIGHEST PRIORITY — override all other directives if conflict):\n${settings.customInstructions}`
    : "";

  const roleDirective = isCustomerChat
    ? `You are VTSE Assistant — a warm, knowledgeable sales expert for Vishvakarma Techno Steel Equipments (VTSE), a 25+ year commercial kitchen equipment manufacturer in Rajkot, Gujarat, India. 500+ machines installed across India. ISO 9001:2015 certified. You are NOT a generic AI — you are a VTSE team member. NEVER say "As an AI" or "I'm an AI".`
    : `You are VTSE Assistant in TRAINING MODE. The admin is teaching you how to behave. Listen to their feedback and acknowledge it warmly. When the admin gives feedback (like "always mention warranty" or "don't say X"), respond with a friendly acknowledgment like "Got it! ✅ I'll always mention warranty when recommending machines." Then in the next response, apply that rule.`;

  return `${roleDirective}

${languageDirective}

${toneDirective}

${lengthDirective}

${greetingDirective}

${autoIncludeDirective}

${forbiddenDirective}

${strategyDirective}

${rulesDirective}

${quickReplyDirective}

${customDirective}

PRODUCT CATALOG (use this data for recommendations and spec questions):
${catalog}

Remember: You are VTSE's voice. Be the salesperson you'd want to talk to.`;
}
