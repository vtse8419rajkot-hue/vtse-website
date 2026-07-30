import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { VTSE } from "@/lib/constants";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Admin AI Chat — for training the AI assistant.
 * Admin can chat with GLM-4 directly, and save Q&A pairs as training data.
 */
export async function POST(req: NextRequest) {
  try {
    const { message, history = [], action } = await req.json();

    // Action: save training pair
    if (action === "save") {
      const { question, answer, keywords } = await req.json();
      await db.aiTraining.create({
        data: {
          id: "ai-" + Date.now().toString(36),
          question,
          answer,
          keywords: keywords || "",
          language: "en",
          active: 1,
        },
      });
      return NextResponse.json({ ok: true, message: "Training data saved" });
    }

    if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });

    // Get all existing training data + product catalog for context
    const [training, products] = await Promise.all([
      db.aiTraining.findMany({ where: { active: true } }),
      db.product.findMany({ where: { active: true }, take: 60 }),
    ]);

    const trainingContext = training.map((t) => `Q: ${t.question}\nA: ${t.answer}`).join("\n\n");
    const catalog = products.map((p) => `- ${p.name} (${p.model}): ${p.shortDesc} | Capacity: ${p.capacity} | Power: ${p.power}`).join("\n");

    const systemPrompt = `You are the VTSE AI Assistant being trained by the admin. You are having a live conversation to help train your responses.

Company: ${VTSE.name}, Rajkot, Gujarat, India
Phone/WhatsApp: ${VTSE.phone}
Email: ${VTSE.email}
ISO 9001:2015 certified, 25+ years experience, 500+ machines installed

Product Catalog:
${catalog}

Existing Training Data (Q&A pairs already saved):
${trainingContext || "None yet"}

MULTI-LANGUAGE SUPPORT:
- You MUST respond in the SAME language the user uses
- Supported languages: Hindi, Gujarati, English, Marathi, Punjabi, Tamil, Telugu, Kannada, Malayalam, Bengali, Urdu, Odia, Assamese, Rajasthani
- If user types in Gujarati, respond in Gujarati
- If user types in Hindi, respond in Hindi
- If user types in English, respond in English
- You can mix languages if the user does (Hinglish, etc.)
- Always be respectful and use appropriate greetings (Namaste, Namaskar, Kem Cho, etc.)

Instructions:
- Respond as the VTSE AI assistant would to a customer
- Be helpful, concise, and friendly
- The admin is testing/training you — respond naturally
- If the admin says "save this" or "train", acknowledge and they will save the Q&A pair
- Keep responses under 150 words`;

    let zai;
    try {
      // Try ZAI.create() first (reads .z-ai-config file)
      zai = await ZAI.create();
    } catch (createErr) {
      // If file-based config fails, try manual config from env or hardcoded
      try {
        const { readFileSync } = await import("fs");
        const { join } = await import("path");
        // Try reading from multiple possible locations
        const configPaths = [
          join(process.cwd(), ".z-ai-config"),
          "/etc/.z-ai-config",
        ];
        let config = null;
        for (const p of configPaths) {
          try {
            const str = readFileSync(p, "utf-8");
            config = JSON.parse(str);
            if (config.baseUrl && config.apiKey) break;
          } catch {}
        }
        if (!config) {
          throw new Error("No z-ai config found in any location");
        }
        // Use constructor directly with config object
        zai = new (ZAI as any)(config);
      } catch (manualErr) {
        console.error("ZAI.create() failed:", createErr);
        console.error("Manual config failed:", manualErr);
        return NextResponse.json({
          reply: `AI SDK error: Could not load z-ai-web-dev-sdk config. The public AI chat (/api/chat) may still work. Error: ${(createErr as Error).message}`,
        });
      }
    }

    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: [
        { role: "system", content: systemPrompt },
        ...history.slice(-10).map((m: any) => ({ role: m.role, content: m.content })),
        { role: "user", content: message },
      ],
      temperature: 0.7,
      max_tokens: 400,
      thinking: { type: "disabled" },
    } as any);

    const reply = (completion as any)?.choices?.[0]?.message?.content || "I'm here to help!";

    return NextResponse.json({ reply });
  } catch (e) {
    console.error("Admin AI chat error:", e);
    return NextResponse.json({
      reply: "Error: " + (e as Error).message,
    });
  }
}
