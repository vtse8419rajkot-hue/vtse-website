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

export async function POST(req: NextRequest) {
  try {
    const { message, history = [] } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    const lower = message.toLowerCase().trim();
    const reply = await processMessage(message, lower, history);
    return NextResponse.json(reply);
  } catch (e) {
    console.error("Chat error:", e);
    return NextResponse.json({
      reply: `I apologize, I'm having trouble right now. Please contact us directly at ${VTSE.phone} or WhatsApp ${VTSE.whatsapp}. Our team will be happy to help!`,
      chips: [{ label: "Open WhatsApp" }],
    });
  }
}

async function processMessage(message: string, lower: string, history: Msg[]) {
  // Step 1: Check if follow-up about specs (uses history context)
  const followUpKeywords = ["price", "cost", "warranty", "spec", "capacity", "power", "size", "dimension", "more detail", "tell me more", "what about"];
  const isFollowUp = followUpKeywords.some((k) => lower.includes(k)) && history.length > 0;
  if (isFollowUp) {
    // Find last product mentioned in history
    const lastProductCtx = [...history].reverse().find((m) => m.role === "assistant" && m.content.includes("VTSE-"));
    if (lastProductCtx) {
      // Try to extract model and get product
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

  // Step 2: Search product catalog (with kitchen terms mapping)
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
    if (keywords.some((k) => lower.includes(k))) {
      return { reply: t.answer, chips: [{ label: "Browse products" }, { label: "Get quote on WhatsApp" }] };
    }
  }

  // Step 4: AI general fallback (GLM-4 with product catalog context)
  return await aiFallback(message, history);
}

async function searchProducts(lower: string) {
  // Apply kitchen terms mapping
  let searchTerms = [lower];
  for (const [term, mapped] of Object.entries(KITCHEN_TERMS)) {
    if (lower.includes(term)) {
      searchTerms.push(mapped);
    }
  }

  const allProducts = await db.product.findMany({ where: { active: true }, take: 200 });
  const scored = allProducts.map((p) => {
    let score = 0;
    const haystack = `${p.name} ${p.model} ${p.shortDesc} ${(p.seoHashtags || []).join(" ")}`.toLowerCase();
    for (const term of searchTerms) {
      const words = term.split(/\s+/).filter((w) => w.length > 2);
      for (const w of words) {
        if (haystack.includes(w)) score += 2;
      }
    }
    if (p.featured) score += 1;
    return { p, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);

  return scored.slice(0, 5).map((x) => x.p);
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
  } catch (e) {
    // SDK not configured — return helpful fallback
    return {
      reply: `I'd be happy to help with that! For detailed information, please contact our team directly:\n\n📞 Call: ${VTSE.phone}\n💬 WhatsApp: ${VTSE.whatsapp}\n📧 Email: ${VTSE.email}\n\nWe're available ${VTSE.hours}.`,
      chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
    };
  }

  // Build product catalog context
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
- Respond in the same language the user uses (Hindi, Gujarati, English, etc.).
- Keep responses under 150 words.`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  const completion = await zai.chat.completions.create({
    model: "glm-4-flash",
    messages: messages as any,
    temperature: 0.7,
    max_tokens: 400,
    thinking: { type: "disabled" },
  } as any);

  const reply = (completion as any)?.choices?.[0]?.message?.content || "I'm here to help! Could you rephrase your question?";

  return {
    reply,
    chips: [{ label: "Get quote on WhatsApp" }, { label: "Browse products" }],
  };
}
