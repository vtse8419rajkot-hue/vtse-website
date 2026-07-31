import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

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

export async function POST(req: NextRequest) {
  try {
    const { name, model, shortDesc, fullDesc, capacity, power, warranty, specs, features } = await req.json();
    const zai = await getZai();
    if (!zai) {
      return NextResponse.json({ error: "AI not configured" }, { status: 500 });
    }

    const productInfo = `Product: ${name}
Model: ${model}
Description: ${shortDesc}
Full Description: ${fullDesc || shortDesc}
Capacity: ${capacity}
Power: ${power}
Warranty: ${warranty}
Technical Specs: ${JSON.stringify(specs || [])}
Key Features: ${JSON.stringify(features || [])}`;

    const prompt = `Based on this product information, generate 6-8 frequently asked questions (FAQs) that a customer would ask about this machine. Return as JSON array of objects with "q" (question) and "a" (answer) fields.

${productInfo}

Rules:
- Questions should be practical (capacity, power, warranty, usage, maintenance, etc.)
- Answers should be concise (1-2 sentences)
- Return ONLY valid JSON array, no markdown
- Example format: [{"q":"What is the capacity?","a":"The capacity is X."}]`;

    const completion = await zai.chat.completions.create({
      model: "glm-4-flash",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 500,
      thinking: { type: "disabled" },
    } as any);

    const content = (completion as any)?.choices?.[0]?.message?.content || "[]";
    // Extract JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    const faqs = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    return NextResponse.json({ faqs });
  } catch (e) {
    console.error("FAQ generation error:", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
