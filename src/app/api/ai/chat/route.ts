import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { VTSE } from "@/lib/constants";
import { detectLanguage, getLanguageName } from "@/lib/kitchen-terms";
import { getAISettings, getLearnedRules, buildSystemPrompt } from "@/lib/ai-settings";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface Msg { role: "user" | "assistant"; content: string; }

async function getZai() {
  try { return await ZAI.create(); } catch {
    try {
      const { readFileSync } = await import("fs");
      const { join } = await import("path");
      const paths = [join(process.cwd(), ".z-ai-config"), "/etc/.z-ai-config"];
      let config: any = null;
      for (const p of paths) { try { const s = readFileSync(p, "utf-8"); config = JSON.parse(s); if (config.baseUrl && config.apiKey) break; } catch {} }
      if (!config) return null;
      return new (ZAI as any)(config);
    } catch { return null; }
  }
}

function buildCatalog(products: any[]): string {
  return products.map((p) => {
    const specs = Array.isArray(p.techSpecs) ? p.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}=${s[1]}`).join(", ") : "";
    const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean).join(", ") : "";
    return `- ${p.name} (${p.model}): ${p.shortDesc} | Cap=${p.capacity||"N/A"} | Pow=${p.power||"N/A"} | War=${p.warranty||"1Yr"} | Stock=${p.stockStatus||"In Stock"}${specs ? ` | Specs: ${specs}` : ""}${features ? ` | Features: ${features}` : ""} | ID=${p.id}`;
  }).join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const { message, history = [], cartItems = [] } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    const lang = detectLanguage(message);
    const langName = getLanguageName(lang);

    const zai = await getZai();
    if (!zai) {
      return NextResponse.json({
        reply: `I'd love to help! 😊 Please contact us at 📞 ${VTSE.phone} or WhatsApp ${VTSE.whatsapp}`,
        chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
      });
    }

    // Load settings + learned rules + product catalog + training data
    const [settings, learnedRules, products, training] = await Promise.all([
      getAISettings(),
      getLearnedRules(),
      db.product.findMany({ where: { active: true }, take: 200 }),
      db.aiTraining.findMany({ where: { active: true } }),
    ]);

    const catalog = buildCatalog(products);
    const systemPrompt = buildSystemPrompt({
      settings,
      catalog,
      learnedRules,
      userLanguage: langName,
      isCustomerChat: true,
    });

    // Add training data as additional context
    const trainingContext = training.length > 0
      ? `\n\nADMIN-TRAINED Q&A (use these answers as reference, adapt naturally):\n${training.map((t) => `Q: ${t.question}\nA: ${t.answer}`).join("\n\n")}`
      : "";
    const fullSystemPrompt = systemPrompt + trainingContext;

    // Cart context if items present
    const cartContext = cartItems && cartItems.length > 0
      ? `\n\nUSER'S CART (${cartItems.length} items): ${cartItems.map((c: any) => `${c.name} (${c.model})`).join(", ")}`
      : "";
    const finalPrompt = fullSystemPrompt + cartContext;

    const messages = [
      { role: "system", content: finalPrompt },
      ...history.slice(-20).map((m: Msg) => ({ role: m.role, content: m.content })),
      { role: "user", content: message },
    ];

    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: messages as any,
      temperature: 0.6,
      max_tokens: 600,
      thinking: { type: "disabled" },
    } as any);

    const reply = (completion as any)?.choices?.[0]?.message?.content;
    if (!reply || !reply.trim()) {
      throw new Error("Empty AI response");
    }

    // Build chips: detect product models mentioned in reply
    const chips: { label: string; productId?: string }[] = [
      { label: "Get quote on WhatsApp" },
      { label: "Browse products" },
    ];
    const modelMatches = reply.match(/VTSE-[A-Z]+-\d+/g);
    if (modelMatches) {
      const uniqueModels = [...new Set(modelMatches)].slice(0, 3);
      uniqueModels.forEach((model) => {
        const product = products.find((p: any) => p.model === model);
        if (product) {
          chips.unshift({ label: `View ${model} →`, productId: product.id });
        }
      });
    }

    return NextResponse.json({
      reply: reply.trim(),
      chips,
      language: langName,
    });
  } catch (e) {
    console.error("AI chat error:", e);
    return NextResponse.json({
      reply: `I'm here to help! 😊 Please contact us at 📞 ${VTSE.phone} or WhatsApp ${VTSE.whatsapp}`,
      chips: [{ label: "Open WhatsApp" }, { label: "Browse products" }],
    });
  }
}
