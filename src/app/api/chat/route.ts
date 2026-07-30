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

async function processMessage(message: string, lower: string, history: Msg[], cartItems: any[] = []) {
  // Step 1: Greeting detection — friendly human-like response
  const greetings = ["hello", "hi", "hey", "namaste", "namaskar", "kem cho", "kemcho", "good morning", "good evening", "good afternoon", "suprabhat"];
  const isGreeting = greetings.some((g) => lower === g || lower.startsWith(g + " ") || lower.startsWith(g + "!") || lower.startsWith(g + ","));
  if (isGreeting && lower.split(/\s+/).length <= 4) {
    // Cart follow-up: if user has items in cart, mention them
    if (cartItems && cartItems.length > 0) {
      const cartList = cartItems.map((c: any) => `• ${c.name} (${c.model})`).join("\n");
      return {
        reply: `Namaste! 🙏 Welcome back to VTSE! 😊

I see you have ${cartItems.length} machine(s) in your cart:
${cartList}

Would you like to:
• Get a quote for these machines?
• Add more machines?
• Ask me anything about these?

I'm here to help — just ask! 😊`,
        chips: [
          { label: "Get quote on WhatsApp" },
          { label: "Show more machines" },
          { label: "Browse products" },
        ],
      };
    }
    return {
      reply: `Namaste! 🙏 Welcome to VTSE. I'm here to help you find the perfect commercial kitchen or food processing machine for your business.

What are you looking for today? For example:
• "I need a namkeen making machine"
• "Show me cooking kettles for bulk cooking"  
• "I want to start a snack business"

Feel free to ask in Gujarati, Hindi, or English! 😊`,
      chips: [
        { label: "Show namkeen machines" },
        { label: "Show cooking kettles" },
        { label: "Show fryers" },
        { label: "Get quote on WhatsApp" },
      ],
    };
  }

  // Cart-related queries
  if (cartItems && cartItems.length > 0) {
    const cartKeywords = ["cart", "my cart", "my items", "my selection", "what did i select", "my machines", "my selection"];
    if (cartKeywords.some((k) => lower.includes(k))) {
      const cartList = cartItems.map((c: any) => `• ${c.name} (${c.model}) — Qty: ${c.qty}`).join("\n");
      return {
        reply: `You have ${cartItems.length} machine(s) in your cart:\n\n${cartList}\n\nWould you like to get a quote for these? I can connect you with our team on WhatsApp for pricing! 😊`,
        chips: [
          { label: "Get quote on WhatsApp" },
          { label: "Browse more products" },
        ],
      };
    }
  }

  // Step 2: Search product catalog
  const productMatches = await searchProducts(lower);
  if (productMatches.length > 0) {
    const top = productMatches[0];
    const others = productMatches.slice(1, 4);
    let reply = `Great! I found something perfect for you! 😊\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n\n`;
    reply += `Here are the details:\n`;
    reply += `• Capacity: ${top.capacity}\n`;
    reply += `• Power: ${top.power}\n`;
    reply += `• Warranty: ${top.warranty}\n`;
    reply += `• Rating: ⭐ ${top.rating}/5\n\n`;
    reply += `You can view full details and specifications by clicking below. Would you like a quote for this machine? I can also show you similar machines if you'd like to compare.`;
    if (others.length > 0) {
      reply += `\n\n**Other machines you might like:**\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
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
  return await aiFallback(message, history);
}

async function searchProducts(lower: string) {
  const searchTerms = new Set<string>();
  for (const [term, mapped] of Object.entries(KITCHEN_TERMS)) {
    if (lower.includes(term)) {
      searchTerms.add(mapped);
      searchTerms.add(term);
    }
  }

  const userWords = lower
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  userWords.forEach((w) => searchTerms.add(w));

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
      }
    }
    if (p.featured) score += 1;
    return { p, score };
  });

  return scored
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.p);
}

async function aiFallback(message: string, history: Msg[]) {
  const zai = await getZai();
  if (!zai) {
    return {
      reply: `I'd be happy to help with that! 😊 For the best assistance, please contact our team directly:\n\n📞 Call: ${VTSE.phone}\n💬 WhatsApp: ${VTSE.whatsapp}\n📧 Email: ${VTSE.email}\n\nWe're available ${VTSE.hours}. Our team speaks Gujarati, Hindi, and English!`,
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
      max_tokens: 300,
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
    return {
      reply: `I understand you're asking about "${message}". 😊 I'd love to help you with that! Could you tell me a bit more about what you need? For example, what will you be using the machine for, and how much capacity do you need? Or feel free to contact our team directly at ${VTSE.phone}.`,
      chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
    };
  }
}
