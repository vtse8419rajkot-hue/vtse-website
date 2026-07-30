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

Instructions:
- Respond as the VTSE AI assistant would to a customer
- Be helpful, concise, and friendly
- The admin is testing/training you — respond naturally
- If the admin says "save this" or "train", acknowledge and they will save the Q&A pair
- Respond in the same language the admin uses
- Keep responses under 150 words`;

    let zai;
    try {
      zai = await ZAI.create();
    } catch (createErr) {
      console.error("ZAI.create() failed:", createErr);
      return NextResponse.json({
        reply: `AI SDK error: ${(createErr as Error).message}. The z-ai-web-dev-sdk needs a config file. On Vercel, this may not be available. Try the public AI chat instead.`,
      });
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
