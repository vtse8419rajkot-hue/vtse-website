import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { genId } from "@/lib/db";
import { VTSE } from "@/lib/constants";
import { detectLanguage, getLanguageName } from "@/lib/kitchen-terms";
import {
  getAISettings,
  saveAISettings,
  getLearnedRules,
  saveLearnedRule,
  deleteLearnedRule,
  buildSystemPrompt,
  type AISettings,
} from "@/lib/ai-settings";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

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
  return products.slice(0, 60).map((p) => {
    const specs = Array.isArray(p.techSpecs) ? p.techSpecs.filter((s: any) => Array.isArray(s) && s[0] && s[1]).map((s: any) => `${s[0]}=${s[1]}`).join(", ") : "";
    const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean).join(", ") : "";
    return `- ${p.name} (${p.model}): ${p.shortDesc} | Cap=${p.capacity||"N/A"} | Pow=${p.power||"N/A"} | War=${p.warranty||"1Yr"}${specs ? ` | ${specs}` : ""}${features ? ` | ${features}` : ""} | ID=${p.id}`;
  }).join("\n");
}

/**
 * Extract a behavior rule from admin feedback using a separate AI call.
 * E.g., admin says "always mention warranty" → rule: "Always mention warranty when recommending products"
 */
async function extractRule(feedbackText: string): Promise<string | null> {
  const zai = await getZai();
  if (!zai) return null;
  try {
    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: [
        { role: "system", content: "You extract a single concise behavior rule from admin feedback. Return ONLY the rule as a simple imperative sentence (no quotes, no explanation). Example: 'Always mention warranty when recommending machines'. If no clear rule can be extracted, return 'NONE'." },
        { role: "user", content: `Admin feedback: "${feedbackText}"\n\nExtract the behavior rule the admin wants the AI to follow:` },
      ] as any,
      temperature: 0.3,
      max_tokens: 100,
      thinking: { type: "disabled" },
    } as any);
    const rule = (completion as any)?.choices?.[0]?.message?.content?.trim();
    if (!rule || rule === "NONE" || rule.length > 200) return null;
    return rule;
  } catch {
    return null;
  }
}

// GET: return current settings + learned rules
export async function GET() {
  try {
    const [settings, rules] = await Promise.all([
      getAISettings(),
      db.aiRule.findMany({ where: { active: true }, orderBy: { id: "desc" } }),
    ]);
    return NextResponse.json({ settings, rules });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message }, { status: 500 });
  }
}

// PUT: save settings
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const settings: AISettings = {
      customInstructions: body.customInstructions || "",
      responseLanguage: body.responseLanguage || "auto",
      tone: body.tone || "friendly",
      responseLength: body.responseLength || "medium",
      greetingStyle: body.greetingStyle || "namaste",
      autoInclude: {
        energy_savings: !!body.autoInclude?.energy_savings,
        warranty: !!body.autoInclude?.warranty,
        made_in_india: !!body.autoInclude?.made_in_india,
        free_installation: !!body.autoInclude?.free_installation,
        lifetime_service: !!body.autoInclude?.lifetime_service,
      },
      forbiddenTopics: Array.isArray(body.forbiddenTopics) ? body.forbiddenTopics : [],
      recommendationStrategy: body.recommendationStrategy || "two_options",
      behaviorRules: Array.isArray(body.behaviorRules) ? body.behaviorRules : [],
      quickReplies: Array.isArray(body.quickReplies) ? body.quickReplies : [],
    };
    await saveAISettings(settings);
    return NextResponse.json({ ok: true, settings });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message }, { status: 500 });
  }
}

// POST: chat in train or test mode
export async function POST(req: NextRequest) {
  try {
    const { mode = "train", message, history = [] } = await req.json();
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message required" }, { status: 400 });
    }

    const zai = await getZai();
    if (!zai) {
      return NextResponse.json({
        reply: "AI is not configured. Please check .z-ai-config setup.",
        extractedRule: null,
      });
    }

    const [settings, learnedRules, products] = await Promise.all([
      getAISettings(),
      getLearnedRules(),
      db.product.findMany({ where: { active: true }, take: 60 }),
    ]);

    const catalog = buildCatalog(products);
    const langName = getLanguageName(detectLanguage(message));

    if (mode === "test") {
      // Test as customer — use the EXACT same prompt as customer chat
      const systemPrompt = buildSystemPrompt({
        settings,
        catalog,
        learnedRules,
        userLanguage: langName,
        isCustomerChat: true,
      });
      const completion = await zai.chat.completions.create({
        model: "glm-4-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...history.slice(-20).map((m: any) => ({ role: m.role, content: m.content })),
          { role: "user", content: message },
        ] as any,
        temperature: 0.6,
        max_tokens: 600,
        thinking: { type: "disabled" },
      } as any);
      const reply = (completion as any)?.choices?.[0]?.message?.content?.trim();
      return NextResponse.json({ reply, extractedRule: null, mode: "test" });
    }

    // TRAIN mode — admin is teaching the AI
    // Detect if this is feedback (starts with keywords like "always", "never", "don't", "should", "must", "remember")
    const feedbackIndicators = /^(always|never|don't|do not|should|must|remember|make sure|ensure|when you|if user|avoid|stop|start)/i;
    const isFeedback = feedbackIndicators.test(message.trim());

    const trainSystemPrompt = `You are VTSE Assistant in TRAINING MODE. The admin is teaching you how to behave.

Current settings:
- Tone: ${settings.tone}
- Language: ${settings.responseLanguage === "auto" ? "auto-detect" : settings.responseLanguage}
- Response length: ${settings.responseLength}

Existing learned rules:
${learnedRules.map((r) => `- ${r}`).join("\n") || "(none yet)"}

${isFeedback ? "The admin just gave you FEEDBACK (a rule or correction). Acknowledge it warmly with a friendly tone and emojis (✅ 👍 😊). Confirm you understood and will apply it. Example: 'Got it! ✅ I'll always mention warranty when recommending machines. Thanks for the feedback! 😊'" : "The admin is chatting with you to test or teach. Respond naturally as the VTSE Assistant would to a customer, but remember this is a training conversation with the admin."}

Keep acknowledgment SHORT (1-2 sentences). Don't be overly verbose.`;

    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: [
        { role: "system", content: trainSystemPrompt },
        ...history.slice(-10).map((m: any) => ({ role: m.role, content: m.content })),
        { role: "user", content: message },
      ] as any,
      temperature: 0.7,
      max_tokens: 300,
      thinking: { type: "disabled" },
    } as any);
    const reply = (completion as any)?.choices?.[0]?.message?.content?.trim();

    // If feedback, extract and save the rule
    let extractedRule: string | null = null;
    if (isFeedback) {
      extractedRule = await extractRule(message);
      if (extractedRule) {
        await saveLearnedRule(extractedRule, "admin_training");
      }
    }

    return NextResponse.json({ reply, extractedRule, mode: "train" });
  } catch (e: any) {
    console.error("AI training error:", e);
    return NextResponse.json({
      reply: "Sorry, I couldn't process that. Please try again.",
      extractedRule: null,
      error: e?.message,
    }, { status: 500 });
  }
}

// DELETE: remove a learned rule
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
    await deleteLearnedRule(id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message }, { status: 500 });
  }
}
