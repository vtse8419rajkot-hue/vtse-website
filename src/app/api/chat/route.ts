import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { KITCHEN_TERMS, VTSE } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const maxDuration = 60;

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

export async function POST(req: NextRequest) {
  try {
    const { message, history = [] } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    const lower = message.toLowerCase().trim();
    const result = await processMessage(message, lower, history);
    // Ensure we always return a valid reply
    if (!result || !result.reply) {
      return NextResponse.json({
        reply: `I'm here to help! Could you tell me more about what you're looking for? You can ask about our kitchen equipment, request a quote, or browse our products.`,
        chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }],
      });
    }
    return NextResponse.json(result);
  } catch (e) {
    console.error("Chat error:", e);
    return NextResponse.json({
      reply: `I apologize, I'm having trouble right now. Please contact us directly at ${VTSE.phone} or WhatsApp ${VTSE.whatsapp}. Our team will be happy to help!`,
      chips: [{ label: "Open WhatsApp" }],
    });
  }
}

async function processMessage(message: string, lower: string, history: Msg[]) {
  // Greeting detection — friendly response, don't search products
  const greetings = ["hello", "hi", "hey", "namaste", "namaskar", "good morning", "good evening", "good afternoon"];
  const isGreeting = greetings.some((g) => lower === g || lower.startsWith(g + " ") || lower.startsWith(g + "!") || lower.startsWith(g + ","));
  if (isGreeting && lower.split(/\s+/).length <= 4) {
    return {
      reply: `Namaste! 🙏 Welcome to VTSE (Vishvakarma Techno Steel Equipments). I'm your AI assistant. I can help you:\n\n• Find the right commercial kitchen or food processing machine\n• Get product specifications and details\n• Request a quote via WhatsApp\n\nWhat are you looking for today? You can ask about namkeen machines, fryers, cooking kettles, and more!`,
      chips: [
        { label: "Show namkeen machines" },
        { label: "Show cooking kettles" },
        { label: "Show fryers" },
        { label: "Get quote on WhatsApp" },
      ],
    };
  }

  // Step 1: Check if follow-up about specs (uses history context)
  const followUpKeywords = ["price", "cost", "warranty", "spec", "capacity", "power", "size", "dimension", "more detail", "tell me more", "what about"];
  const isFollowUp = followUpKeywords.some((k) => lower.includes(k)) && history.length > 0;
  if (isFollowUp) {
    const lastProductCtx = [...history].reverse().find((m) => m.role === "assistant" && m.content.includes("VTSE-"));
    if (lastProductCtx) {
      const modelMatch = lastProductCtx.content.match(/VTSE-[A-Z]+-\d+/);
      if (modelMatch) {
        const product = await db.product.findFirst({ where: { model: { contains: modelMatch[0] } } });
        if (product) {
          return {
            reply: buildProductDetail(product, message),
            chips: [
              { label: `View ${product.model}`, productId: product.id },
              { label: "Get quote on WhatsApp" },
            ],
          };
        }
      }
    }
  }

  // Step 2: Search product catalog (smarter — only match meaningful keywords)
  const productMatches = await searchProducts(lower);
  if (productMatches.length > 0) {
    const top = productMatches[0];
    const others = productMatches.slice(1, 4);
    let reply = `I found some great options for you! 🎯\n\n**${top.name}** (${top.model})\n${top.shortDesc}\n\n• Capacity: ${top.capacity}\n• Power: ${top.power}\n• Warranty: ${top.warranty}\n• Rating: ⭐ ${top.rating}/5\n\nWould you like more details or a quote?`;
    if (others.length > 0) {
      reply += `\n\n**Other related machines:**\n${others.map((p) => `• ${p.name} (${p.model})`).join("\n")}`;
    }
    return {
      reply,
      chips: [
        { label: `View ${top.model}`, productId: top.id },
        { label: "Get quote on WhatsApp" },
        ...others.slice(0, 2).map((p) => ({ label: `View ${p.model}`, productId: p.id })),
      ],
    };
  }

  // Step 3: Check AI training data (keyword matching)
  const training = await db.aiTraining.findMany({ where: { active: true } });
  for (const t of training) {
    const keywords = (t.keywords || "").toLowerCase().split(/[,\s]+/).filter(Boolean);
    if (keywords.some((k) => k.length > 2 && lower.includes(k))) {
      return { reply: t.answer, chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }] };
    }
  }

  // Step 4: AI general fallback (GLM-4 with product catalog context)
  return await aiFallback(message, history);
}

async function searchProducts(lower: string) {
  // Apply kitchen terms mapping (samosa→fryer, namkeen→extruder, etc.)
  const searchTerms = new Set<string>();
  for (const [term, mapped] of Object.entries(KITCHEN_TERMS)) {
    if (lower.includes(term)) {
      searchTerms.add(mapped);
      searchTerms.add(term);
    }
  }

  // Extract meaningful keywords from the user message (exclude stopwords)
  const userWords = lower
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  userWords.forEach((w) => searchTerms.add(w));

  // If no meaningful terms, return empty (don't match random products)
  if (searchTerms.size === 0) return [];

  const allProducts = await db.product.findMany({ where: { active: true }, take: 200 });
  const scored = allProducts.map((p) => {
    let score = 0;
    const haystack = `${p.name} ${p.model} ${p.shortDesc} ${(p.seoHashtags || []).join(" ")}`.toLowerCase();
    for (const term of searchTerms) {
      // Match whole term phrase first (higher weight)
      if (term.length > 3 && haystack.includes(term)) score += 5;
      // Then match individual words in term
      const words = term.split(/\s+/).filter((w) => w.length > 2);
      for (const w of words) {
        if (haystack.includes(w)) score += 2;
      }
    }
    if (p.featured) score += 1;
    return { p, score };
  });

  // Only return products with a meaningful score (>= 4 to avoid weak matches)
  return scored
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => x.p);
}

function buildProductDetail(p: any, question: string) {
  const lower = question.toLowerCase();
  let answer = `Here are the details for **${p.name}** (${p.model}):\n\n`;
  if (lower.includes("price") || lower.includes("cost")) {
    answer += `For pricing of ${p.model}, please share your requirement via WhatsApp at ${VTSE.phone} and our team will provide a detailed quotation.\n\n`;
  }
  if (lower.includes("warranty")) {
    answer += `**Warranty:** ${p.warranty}\n\n`;
  }
  if (lower.includes("spec") || lower.includes("capacity") || lower.includes("power") || lower.includes("detail")) {
    answer += `**Specifications:**\n`;
    (p.techSpecs || []).forEach((s: any) => { answer += `• ${s[0]}: ${s[1]}\n`; });
    answer += `\n`;
  }
  answer += `${p.shortDesc}\n\n**Key Features:**\n`;
  (p.keyFeatures || []).slice(0, 4).forEach((f: string) => { answer += `✓ ${f}\n`; });
  answer += `\nWould you like a quote or more information?`;
  return answer;
}

async function aiFallback(message: string, history: Msg[]) {
  let zai;
  try {
    zai = await ZAI.create();
  } catch {
    // Try manual config loading
    try {
      const { readFileSync } = await import("fs");
      const { join } = await import("path");
      const configPaths = [join(process.cwd(), ".z-ai-config"), "/etc/.z-ai-config"];
      let config = null;
      for (const p of configPaths) {
        try { const str = readFileSync(p, "utf-8"); config = JSON.parse(str); if (config.baseUrl && config.apiKey) break; } catch {}
      }
      if (!config) throw new Error("no config");
      zai = new (ZAI as any)(config);
    } catch {
      return {
        reply: `I'd be happy to help with that! For detailed information, please contact our team directly:\n\n📞 Call: ${VTSE.phone}\n💬 WhatsApp: ${VTSE.whatsapp}\n📧 Email: ${VTSE.email}\n\nWe're available ${VTSE.hours}.`,
        chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
      };
    }
  }

  // Build product catalog context (compact)
  const products = await db.product.findMany({ where: { active: true }, take: 60 });
  const catalog = products.map((p) => `- ${p.name} (${p.model}): ${p.shortDesc} | Capacity: ${p.capacity} | Power: ${p.power}`).join("\n");

  const systemPrompt = `You are the VTSE (Vishvakarma Techno Steel Equipments) AI Assistant, a helpful sales assistant for a commercial kitchen equipment and food processing machinery manufacturer in Rajkot, India.

Company info:
- Name: ${VTSE.name}
- Location: Rajkot, Gujarat, India
- Phone/WhatsApp: ${VTSE.phone}
- Email: ${VTSE.email}
- ISO 9001:2015 certified, 25+ years experience, 500+ machines installed
- SS 304 stainless steel construction, 1-year warranty, free installation, lifetime service
- Business hours: ${VTSE.hours}

Product catalog (name, model, description, capacity, power):
${catalog}

Guidelines:
- Be concise, friendly, and helpful. Use emojis sparingly.
- Recommend specific products from the catalog when relevant.
- For pricing, ask customers to contact via WhatsApp ${VTSE.phone}.
- If asked about something unrelated to kitchen/food equipment, politely redirect.
- MULTI-LANGUAGE: Respond in the SAME language the user uses. Support ALL Indian languages: Hindi, Gujarati, English, Marathi, Punjabi, Tamil, Telugu, Kannada, Malayalam, Bengali, Urdu, Odia, Assamese, Rajasthani. If user types in Gujarati → respond in Gujarati. If Hindi → Hindi. If English → English. Mix languages if user does (Hinglish).
- Keep responses under 150 words.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  try {
    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: messages as any,
      temperature: 0.7,
      max_tokens: 400,
      thinking: { type: "disabled" },
    } as any);

    const reply = (completion as any)?.choices?.[0]?.message?.content;
    if (!reply || !reply.trim()) {
      throw new Error("Empty response from AI");
    }
    return {
      reply: reply.trim(),
      chips: [{ label: "Get quote on WhatsApp" }, { label: "Browse products" }],
    };
  } catch (e) {
    console.error("GLM-4 fallback error:", e);
    return {
      reply: `I understand you're asking about "${message}". I'd love to help! For the most accurate information, please reach our team:\n\n📞 ${VTSE.phone}\n💬 WhatsApp: ${VTSE.whatsapp}\n\nOr ask me about specific machines like namkeen maker, fryer, cooking kettle, etc.`,
      chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
    };
  }
}
