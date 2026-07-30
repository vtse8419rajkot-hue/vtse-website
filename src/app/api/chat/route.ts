import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { KITCHEN_TERMS, VTSE } from "@/lib/constants";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

// Common words that should NOT trigger product matches
const STOPWORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being", "have", "has", "had",
  "do", "does", "did", "will", "would", "could", "should", "may", "might", "must", "can",
  "i", "you", "he", "she", "it", "we", "they", "me", "him", "her", "us", "them",
  "my", "your", "his", "its", "our", "their", "this", "that", "these", "those",
  "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "by", "from",
  "up", "about", "into", "through", "during", "before", "after", "above", "below",
  "how", "what", "when", "where", "why", "who", "which", "whose", "whom",
  "hello", "hi", "hey", "namaste", "namaskar", "please", "thanks", "thank",
  "tell", "show", "give", "get", "want", "need", "like", "know", "see",
  "good", "bad", "ok", "okay", "yes", "no", "not", "very", "just", "also",
  "there", "here", "now", "then", "so", "if", "as", "than", "too", "more",
  "some", "any", "all", "each", "every", "both", "few", "many", "much",
  "help", "helping", "about", "company", "your", "name", "who", "are", "you",
]);

// Helper: load ZAI SDK with fallback config loading
async function getZai() {
  try {
    return await ZAI.create();
  } catch {
    try {
      const { readFileSync } = await import("fs");
      const { join } = await import("path");
      const configPaths = [join(process.cwd(), ".z-ai-config"), "/etc/.z-ai-config"];
      let config: any = null;
      for (const p of configPaths) {
        try { const str = readFileSync(p, "utf-8"); config = JSON.parse(str); if (config.baseUrl && config.apiKey) break; } catch {}
      }
      if (!config) throw new Error("no config");
      return new (ZAI as any)(config);
    } catch {
      return null;
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const { message, history = [], cartItems = [] } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    const lower = message.toLowerCase().trim();
    const result = await processMessage(message, lower, history, cartItems);
    if (!result || !result.reply) {
      return NextResponse.json({
        reply: "I'm here to help! Could you tell me more about what you're looking for? You can ask about our kitchen equipment, request a quote, or browse our products.",
        chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }],
      });
    }
    return NextResponse.json(result);
  } catch (e) {
    console.error("Chat error:", e);
    return NextResponse.json({
      reply: `I apologize for the inconvenience. Please contact us directly at ${VTSE.phone} or WhatsApp ${VTSE.whatsapp}. Our team will be happy to help!`,
      chips: [{ label: "Open WhatsApp" }],
    });
  }
}

// Detect language from message
function detectLanguage(message: string): "gujarati" | "hindi" | "english" {
  // Gujarati Unicode range: U+0A80–U+0AFF
  if (/[\u0A80-\u0AFF]/.test(message)) return "gujarati";
  // Hindi (Devanagari) Unicode range: U+0900–U+097F
  if (/[\u0900-\u097F]/.test(message)) return "hindi";
  return "english";
}

async function processMessage(message: string, lower: string, history: Msg[], cartItems: any[] = []) {
  const lang = detectLanguage(message);

  // Step 1: Greeting detection — language-aware
  const greetings = ["hello", "hi", "hey", "namaste", "namaskar", "kem cho", "kemcho", "good morning", "good evening", "good afternoon", "suprabhat"];
  const isGreeting = greetings.some((g) => lower === g || lower.startsWith(g + " ") || lower.startsWith(g + "!") || lower.startsWith(g + ","));
  // Also check Gujarati/Hindi greetings
  const isGujGreeting = /નમસ્તે|કેમ છો|કેમચો|જય શ્રી કૃષ્ણ/.test(message);
  const isHinGreeting = /नमस्ते|नमस्कार|कैसे हो|क्या हाल/.test(message);

  if ((isGreeting || isGujGreeting || isHinGreeting) && message.split(/\s+/).length <= 5) {
    // Cart follow-up: if user has items in cart, mention them
    if (cartItems && cartItems.length > 0) {
      const cartList = cartItems.map((c: any) => `• ${c.name} (${c.model})`).join("\n");
      if (lang === "gujarati") {
        return {
          reply: `નમસ્તે! 🙏 VTSE માં પાછા સ્વાગત છે! 😊\n\nતમારા કાર્ટમાં ${cartItems.length} મશીન છે:\n${cartList}\n\nશું તમે આ મશીન માટે ભાવ જાણવા માંગો છો? 🤔`,
          chips: [{ label: "WhatsApp પર ભાવ મેળવો" }, { label: "વધુ મશીન જુઓ" }],
        };
      }
      if (lang === "hindi") {
        return {
          reply: `नमस्ते! 🙏 VTSE में वापस स्वागत है! 😊\n\nआपके कार्ट में ${cartItems.length} मशीन हैं:\n${cartList}\n\nक्या आप इनके लिए कीमत जानना चाहते हैं? 🤔`,
          chips: [{ label: "WhatsApp पर कीमत पाएं" }, { label: "और मशीन देखें" }],
        };
      }
      return {
        reply: `Namaste! 🙏 Welcome back to VTSE! 😊\n\nYou have ${cartItems.length} machine(s) in your cart:\n${cartList}\n\nWould you like a quote for these? 🤔`,
        chips: [{ label: "Get quote on WhatsApp" }, { label: "Show more machines" }],
      };
    }
    // No cart items — greeting based on language
    if (lang === "gujarati") {
      return {
        reply: `નમસ્તે! 🙏 VTSE માં આપનું સ્વાગત છે! 😊\n\nહું તમને યોગ્ય મશીન શોધવામાં મદદ કરીશ. તમને શું જોઈએ છે?\n\nદાખલા તરીકે:\n• "મને નમકીન મશીન જોઈએ"\n• "કૂકિંગ કેટલ બતાવો"\n• "ફ્રાયર જોઈએ"`,
        chips: [{ label: "નમકીન મશીન બતાવો" }, { label: "કૂકિંગ કેટલ" }, { label: "ફ્રાયર" }, { label: "WhatsApp પર વાત કરો" }],
      };
    }
    if (lang === "hindi") {
      return {
        reply: `नमस्ते! 🙏 VTSE में आपका स्वागत है! 😊\n\nमैं आपको सही मशीन खोजने में मदद करूंगा। आपको क्या चाहिए?\n\nउदाहरण:\n• "मुझे नमकीन मशीन चाहिए"\n• "कुकिंग केटल दिखाओ"\n• "फ्रायर चाहिए"`,
        chips: [{ label: "नमकीन मशीन दिखाओ" }, { label: "कुकिंग केटल" }, { label: "फ्रायर" }, { label: "WhatsApp पर बात करें" }],
      };
    }
    return {
      reply: `Namaste! 🙏 Welcome to VTSE! 😊\n\nI'm here to help you find the perfect machine. What are you looking for?\n\nExamples:\n• "I need a namkeen making machine"\n• "Show me cooking kettles"\n• "I want a fryer"`,
      chips: [{ label: "Show namkeen machines" }, { label: "Show cooking kettles" }, { label: "Show fryers" }, { label: "Get quote on WhatsApp" }],
    };
  }

  // Cart-related queries (language-aware)
  if (cartItems && cartItems.length > 0) {
    const cartKeywords = ["cart", "my cart", "my items", "my selection", "what did i select", "my machines"];
    if (cartKeywords.some((k) => lower.includes(k))) {
      const cartList = cartItems.map((c: any) => `• ${c.name} (${c.model}) — Qty: ${c.qty}`).join("\n");
      return {
        reply: lang === "gujarati" ? `તમારા કાર્ટમાં ${cartItems.length} મશીન છે:\n\n${cartList}\n\nભાવ માટે WhatsApp પર સંપર્ક કરો! 😊` : lang === "hindi" ? `आपके कार्ट में ${cartItems.length} मशीन हैं:\n\n${cartList}\n\nकीमत के लिए WhatsApp पर संपर्क करें! 😊` : `You have ${cartItems.length} machine(s) in your cart:\n\n${cartList}\n\nGet a quote on WhatsApp! 😊`,
        chips: [{ label: "Get quote on WhatsApp" }, { label: "Browse more products" }],
      };
    }
  }

  // Step 2: Search product catalog — language-aware, requirement-based (human-like)
  const productMatches = await searchProducts(lower);
  if (productMatches.length > 0) {
    const top = productMatches[0];
    const others = productMatches.slice(1, 4);
    let reply = "";
    // Human-like: FIRST ask about requirements, THEN suggest machine
    if (lang === "gujarati") {
      reply = `ચોક્કસ! 👍 હું તમને મદદ કરીશ. પહેલા થોડી વિગતો જાણી લઈએ: 🤔\n\n`;
      reply += `1️⃣ આ મશીન શું બનાવવા માટે છે? (દા.ત. નમકીન, સમોસા, જ્યુસ)\n`;
      reply += `2️⃣ દરરોજ કેટલું ઉત્પાદન જોઈએ? (કિલો/લિટર માં)\n`;
      reply += `3️⃣ રેસ્ટોરન્ટ છે કે ફેક્ટરી?\n\n`;
      reply += `આ જણાવો અને હું તમને સાચું મશીન સૂચવીશ! 😊\n\n`;
      reply += `ત્યાર સુધી, આ મશીન જુઓ:\n**${top.name}** (${top.model})\n${top.shortDesc}\n• ક્ષમતા: ${top.capacity} • પાવર: ${top.power}`;
      if (others.length > 0) reply += `\n\n**બીજા વિકલ્પ:**\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
    } else if (lang === "hindi") {
      reply = `बिल्कुल! 👍 मैं आपकी मदद करूंगा। पहले कुछ जानकारी ले लेते हैं: 🤔\n\n`;
      reply += `1️⃣ यह मशीन क्या बनाने के लिए है? (जैसे नमकीन, समोसा, जूस)\n`;
      reply += `2️⃣ रोज़ कितना उत्पादन चाहिए? (किलो/लीटर में)\n`;
      reply += `3️⃣ रेस्टोरेंट है या फैक्टरी?\n\n`;
      reply += `यह बताएं और मैं सही मशीन सुझाऊंगा! 😊\n\n`;
      reply += `तब तक, यह मशीन देखें:\n**${top.name}** (${top.model})\n${top.shortDesc}\n• क्षमता: ${top.capacity} • पावर: ${top.power}`;
      if (others.length > 0) reply += `\n\n**अन्य विकल्प:**\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
    } else {
      reply = `Sure! 👍 I'd love to help. Let me ask a few questions first to find the perfect machine: 🤔\n\n`;
      reply += `1️⃣ What will you be making? (e.g. namkeen, samosa, juice)\n`;
      reply += `2️⃣ How much production per day? (in kg/litres)\n`;
      reply += `3️⃣ Is this for a restaurant or factory?\n\n`;
      reply += `Tell me these details and I'll suggest the right machine! 😊\n\n`;
      reply += `Meanwhile, check this out:\n**${top.name}** (${top.model})\n${top.shortDesc}\n• Capacity: ${top.capacity} • Power: ${top.power}`;
      if (others.length > 0) reply += `\n\n**Other options:**\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
    }
    return {
      reply,
      chips: [
        { label: `View ${top.model} →`, productId: top.id },
        { label: "Get quote on WhatsApp" },
        ...others.slice(0, 2).map((p) => ({ label: `View ${p.model} →`, productId: p.id })),
      ],
    };
  }

  // Step 3: Check AI training data
  const training = await db.aiTraining.findMany({ where: { active: true } });
  for (const t of training) {
    const keywords = (t.keywords || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
    if (keywords.some((k) => k.length > 2 && lower.includes(k))) {
      return { reply: t.answer, chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }] };
    }
  }

  // Step 4: AI general fallback — real human-like conversation
  return await aiFallback(message, history, lang);
}

async function searchProducts(lower: string) {
  const searchTerms = new Set<string>();
  for (const [term, mapped] of Object.entries(KITCHEN_TERMS)) {
    if (lower.includes(term)) {
      searchTerms.add(mapped);
      searchTerms.add(term);
    }
  }

  // Extract words — handle typos by also adding partial matches
  const userWords = lower
    .split(/[^a-z0-9\u0A80-\u0AFF\u0900-\u097F]+/) // include Gujarati + Hindi chars
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  userWords.forEach((w) => searchTerms.add(w));

  // Fuzzy matching: if user typed "namkimachine" (typo), try "namkeen" partial
  const typoFixes: Record<string, string> = {
    "namkimachine": "namkeen",
    "namkinmachine": "namkeen",
    "namkin": "namkeen",
    "namki": "namkeen",
    "fryer": "fryer",
    "kettel": "kettle",
    "katel": "kettle",
    "mixer": "mixer",
    "grinder": "grinder",
    "oven": "oven",
    "juicer": "juicer",
    "freezer": "freezer",
    "fridge": "refrigerator",
    "tandoor": "tandoor",
  };
  for (const [typo, correct] of Object.entries(typoFixes)) {
    if (lower.includes(typo)) searchTerms.add(correct);
  }

  if (searchTerms.size === 0) return [];

  const allProducts = await db.product.findMany({ where: { active: true }, take: 200 });
  const scored = allProducts.map((p) => {
    let score = 0;
    const haystack = `${p.name} ${p.model} ${p.shortDesc} ${p.fullDesc || ""} ${(p.seoHashtags || []).join(" ")}`.toLowerCase();
    for (const term of searchTerms) {
      if (term.length > 3 && haystack.includes(term)) score += 5;
      const words = term.split(/\s+/).filter((w) => w.length > 2);
      for (const w of words) {
        if (haystack.includes(w)) score += 2;
        // Partial match (first 4 chars) for fuzzy
        if (w.length >= 4 && haystack.includes(w.slice(0, 4))) score += 1;
      }
    }
    if (p.featured) score += 1;
    return { p, score };
  });

  return scored
    .filter((x) => x.score >= 3) // lowered threshold from 4 to 3
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.p);
}

async function aiFallback(message: string, history: Msg[], lang: "gujarati" | "hindi" | "english" = "english") {
  const zai = await getZai();
  if (!zai) {
    const langNote = lang === "gujarati" ? "અમારી ટીમ ગુજરાતી, હિન્દી અને અંગ્રેજી બોલે છે!" : lang === "hindi" ? "हमारी टीम गुजराती, हिंदी और अंग्रेजी बोलती है!" : "Our team speaks Gujarati, Hindi, and English!";
    return {
      reply: `I'd be happy to help! 😊 Please contact our team:\n\n📞 ${VTSE.phone}\n💬 WhatsApp: ${VTSE.whatsapp}\n\n${langNote}`,
      chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
    };
  }

  // Build product catalog context (compact)
  const products = await db.product.findMany({ where: { active: true }, take: 60 });
  const catalog = products.map((p) => `- ${p.name} (${p.model}): ${p.shortDesc} | Capacity: ${p.capacity} | Power: ${p.power} | ID: ${p.id}`).join("\n");

  const systemPrompt = `You are the VTSE AI Assistant — but you must talk like a REAL HUMAN, not like an AI bot. You are a friendly, knowledgeable sales executive at Vishvakarma Techno Steel Equipments in Rajkot, India.

CRITICAL RULES — TALK LIKE A HUMAN:
1. Be warm, friendly, and conversational — like talking to a friend
2. Use natural language, not robotic phrases
3. Ask follow-up questions to understand their needs better
4. If someone asks for a machine, ask: "What will you be making?" or "How much capacity do you need?" or "Is this for a restaurant, factory, or small business?"
5. Give specific product recommendations with details
6. Use occasional emojis (😊, 👍, 🙏) but don't overdo it
7. Keep responses SHORT and natural (2-4 sentences usually)
8. If you don't know something, say so honestly and offer to connect them with the team
9. NEVER say "As an AI" or "I'm an AI assistant" — you are a VTSE team member
10. Use the person's name if they mention it

MULTI-LANGUAGE — VERY IMPORTANT:
- Respond in the EXACT same language the user uses
- If user writes in Gujarati → respond in Gujarati (ગુજરાતી)
- If user writes in Hindi → respond in Hindi (हिंदी)
- If user writes in English → respond in English
- Support ALL Indian languages: Hindi, Gujarati, English, Marathi, Punjabi, Tamil, Telugu, Kannada, Malayalam, Bengali, Urdu, Odia, Assamese, Rajasthani
- If user mixes languages (Hinglish), mix your response too
- Use appropriate greetings: Namaste (Hindi), Namaskar (Gujarati/Marathi), Kem Cho (Gujarati), Sat Sri Akal (Punjabi), Vanakkam (Tamil), etc.

COMPANY INFO:
- Name: ${VTSE.name}
- Location: Rajkot, Gujarat, India
- Phone/WhatsApp: ${VTSE.phone}
- Email: ${VTSE.email}
- ISO 9001:2015 certified, 25+ years experience, 500+ machines installed
- SS 304 stainless steel, 1-year warranty, free installation, lifetime service
- Business hours: ${VTSE.hours}

PRODUCT CATALOG (auto-updated when new products are added):
${catalog}

WHEN RECOMMENDING PRODUCTS:
- Mention the product name and model
- Give a clickable link format: "View [Product Name] →" (the system will make it clickable)
- Ask if they want more details or a quote
- For pricing, say "Let me connect you with our team for the best price" and suggest WhatsApp

REMEMBER: You are a helpful human sales executive, NOT an AI bot. Be natural, friendly, and genuinely helpful!`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  try {
    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: messages as any,
      temperature: 0.8,
      max_tokens: 200,
      thinking: { type: "disabled" },
    } as any);

    const reply = (completion as any)?.choices?.[0]?.message?.content;
    if (!reply || !reply.trim()) {
      throw new Error("Empty response from AI");
    }

    // Extract product IDs mentioned in the reply to create clickable chips
    const chips: { label: string; productId?: string }[] = [
      { label: "Get quote on WhatsApp" },
      { label: "Browse products" },
    ];

    // Find product models mentioned in reply and add clickable chips
    const modelMatches = reply.match(/VTSE-[A-Z]+-\d+/g);
    if (modelMatches) {
      const mentionedProducts = products.filter((p) => modelMatches.includes(p.model));
      mentionedProducts.slice(0, 2).forEach((p) => {
        chips.unshift({ label: `View ${p.model} →`, productId: p.id });
      });
    }

    return {
      reply: reply.trim(),
      chips,
    };
  } catch (e) {
    console.error("GLM-4 fallback error:", e);
    // Language-aware error fallback
    if (lang === "gujarati") {
      return {
        reply: `માફ કરશો, હું હમણાં જવાબ આપી શકતો નથી. 😅 કૃપા કરીને થોડી વિગતો આપો:\n\n• તમને શું બનાવવું છે?\n• કેટલું ઉત્પાદન જોઈએ?\n• રેસ્ટોરન્ટ કે ફેક્ટરી?\n\nઅથવા સીધો સંપર્ક કરો: 📞 ${VTSE.phone}`,
        chips: [{ label: "WhatsApp પર વાત કરો" }, { label: "પ્રોડક્ટ્સ જુઓ" }],
      };
    }
    if (lang === "hindi") {
      return {
        reply: `माफ कीजिए, मैं अभी जवाब नहीं दे पा रहा। 😅 कृपया कुछ जानकारी दें:\n\n• आप क्या बनाना चाहते हैं?\n• कितना उत्पादन चाहिए?\n• रेस्टोरेंट या फैक्टरी?\n\nया सीधे संपर्क करें: 📞 ${VTSE.phone}`,
        chips: [{ label: "WhatsApp पर बात करें" }, { label: "प्रोडक्ट्स देखें" }],
      };
    }
    return {
      reply: `I'd love to help! 😊 Could you tell me more:\n\n• What will you be making?\n• How much production do you need?\n• Restaurant or factory?\n\nOr contact us: 📞 ${VTSE.phone}`,
      chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
    };
  }
}
