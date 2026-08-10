import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { getSession } from "@/lib/auth";
import { getAITraining, addLearnedRule } from "@/lib/ai-settings";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

interface Msg { role: string; content: string; }

const TRAIN_MODE_PROMPT = `You are an AI in TRAINING MODE. Admin is training you via WhatsApp-style chat.

Listen to admin's feedback, acknowledge what you understood, confirm you'll follow it.
Be conversational, warm, concise. Use emojis (✅ 👍 🙏 😊).
Respond in the SAME language admin uses. You are MULTILINGUAL.

If admin gives feedback (like "always mention X" or "never say Y"), acknowledge warmly:
- "Got it! ✅ I'll always mention X when recommending machines."
- "Understood! 👍 I'll never say Y from now on."

If admin is just chatting/testing, respond naturally as VTSE Assistant would.`;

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

export async function POST(req: NextRequest) {
  try {
    const admin = await getSession();
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { messages, mode = "train" } = body as { messages: Msg[]; mode: "train" | "test" };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "messages array required" }, { status: 400 });
    }

    const zai = await getZai();
    if (!zai) {
      return NextResponse.json({
        reply: "AI is not configured on this server. Please check .z-ai-config setup. 😅",
        extractedRule: null,
      });
    }

    // Fetch current training settings (includes current rules)
    const training = await getAITraining();
    const currentRules = Array.isArray(training.rules) ? training.rules : [];

    if (mode === "test") {
      // Test mode — respond as if talking to a real customer
      // Use the same system prompt as customer chat
      const { buildSystemPrompt, buildCatalog } = await import("@/lib/ai-settings");
      const { db } = await import("@/lib/db");
      const products = await db.product.findMany({ where: { active: true }, take: 60 });
      const catalog = buildCatalog(products);
      const systemPrompt = buildSystemPrompt(training, catalog);

      const sdkMessages = [
        { role: "system", content: systemPrompt },
        ...messages.map((m: Msg) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
      ];

      const response = await zai.chat.completions.create({
        model: "glm-4-flash",
        messages: sdkMessages as any,
        temperature: 0.6,
        max_tokens: 600,
        thinking: { type: "disabled" },
      } as any);

      const reply = (response as any)?.choices?.[0]?.message?.content || "I apologize, I couldn't generate a response.";
      return NextResponse.json({ reply: reply.trim(), extractedRule: null, mode: "test" });
    }

    // TRAIN mode
    const systemPrompt = `${TRAIN_MODE_PROMPT}\n\n=== CURRENT RULES ===\n${currentRules.map((r: string, i: number) => `${i + 1}. ${r}`).join("\n") || "(none yet)"}`;

    const sdkMessages = [
      { role: "system", content: systemPrompt },
      ...messages.map((m: Msg) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
    ];

    const response = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: sdkMessages as any,
      temperature: 0.8,
      max_tokens: 500,
      thinking: { type: "disabled" },
    } as any);

    const reply = (response as any)?.choices?.[0]?.message?.content || "Sorry, I didn't catch that.";

    // Auto-extract rule from admin's message
    let extractedRule: string | null = null;
    const lastUserMsg = [...messages].reverse().find((m: Msg) => m.role === "user");
    if (lastUserMsg) {
      try {
        const extractResponse = await zai.chat.completions.create({
          model: "glm-4-flash",
          messages: [
            {
              role: "system",
              content: `Extract an actionable behavior rule from admin feedback. Output ONLY the rule (under 100 chars, start with a verb like "Always", "Never", "Remember"). If just chatting/testing, output "NO_RULE".`,
            },
            { role: "user", content: `Admin's message: "${lastUserMsg.content}"\nAI's acknowledgment: "${reply}"` },
          ] as any,
          temperature: 0.2,
          max_tokens: 100,
          thinking: { type: "disabled" },
        } as any);
        const extracted = (extractResponse as any)?.choices?.[0]?.message?.content?.trim();
        if (extracted && extracted !== "NO_RULE" && extracted.length > 5 && extracted.length < 200) {
          extractedRule = extracted;
          await addLearnedRule(extracted);
        }
      } catch (e) {
        console.error("[rule extract]", e);
      }
    }

    return NextResponse.json({ reply: reply.trim(), extractedRule, mode: "train" });
  } catch (e: any) {
    console.error("[training chat]", e);
    return NextResponse.json({ error: "Server error", details: e?.message }, { status: 500 });
  }
}
