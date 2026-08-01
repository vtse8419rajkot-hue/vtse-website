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

// Generate FAQs locally from product data (fallback if AI fails)
function generateLocalFAQs(p: any): { q: string; a: string }[] {
  const faqs: { q: string; a: string }[] = [];
  if (p.capacity) faqs.push({ q: `What is the capacity of ${p.name}?`, a: `The capacity of ${p.name} is ${p.capacity}.` });
  if (p.power) faqs.push({ q: `What power supply does it require?`, a: `This machine requires ${p.power} power supply.` });
  if (p.warranty) faqs.push({ q: `What is the warranty period?`, a: `The warranty period is ${p.warranty}.` });
  faqs.push({ q: `What material is used in construction?`, a: `All VTSE machines are built with SS 304 food-grade stainless steel for durability and hygiene.` });
  faqs.push({ q: `Do you provide free installation?`, a: `Yes, we provide free installation and demo across India.` });
  faqs.push({ q: `Is this machine suitable for commercial use?`, a: `Yes, this machine is designed for commercial/industrial use in restaurants, hotels, factories, and catering businesses.` });
  faqs.push({ q: `How can I get a price quote?`, a: `Please contact us at +91 99985 28142 or WhatsApp for a detailed quotation.` });
  faqs.push({ q: `Do you offer customization?`, a: `Yes, we can customize capacity, power source, and dimensions based on your requirements.` });
  return faqs;
}

export async function POST(req: NextRequest) {
  try {
    const { name, model, shortDesc, fullDesc, capacity, power, warranty, specs, features } = await req.json();

    // Try AI first with short timeout
    const zai = await getZai();
    if (zai) {
      try {
        const productInfo = `Product: ${name} (${model})
Description: ${shortDesc}
Capacity: ${capacity}
Power: ${power}
Warranty: ${warranty}`;

        const prompt = `Generate 6 FAQ questions and answers for this product. Return ONLY a JSON array like [{"q":"question","a":"answer"}].

${productInfo}`;

        const completion = await Promise.race([
          zai.chat.completions.create({
            model: "glm-4-flash",
            messages: [
              { role: "system", content: "Return only valid JSON array. No markdown." },
              { role: "user", content: prompt },
            ],
            temperature: 0.5,
            max_tokens: 400,
            thinking: { type: "disabled" },
          } as any),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 20000)),
        ]) as any;

        const content = completion?.choices?.[0]?.message?.content || "";
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          let faqs = JSON.parse(jsonMatch[0]);
          faqs = faqs.filter((f: any) => f && f.q && f.a);
          if (faqs.length > 0) {
            return NextResponse.json({ faqs, source: "ai" });
          }
        }
      } catch (aiErr) {
        console.error("AI FAQ failed, using local:", aiErr);
      }
    }

    // Fallback: generate FAQs locally from product data
    const localFaqs = generateLocalFAQs({ name, model, shortDesc, capacity, power, warranty, specs, features });
    return NextResponse.json({ faqs: localFaqs, source: "local" });
  } catch (e) {
    console.error("FAQ generation error:", e);
    // Still return local FAQs on error
    const localFaqs = generateLocalFAQs({ name: "this machine", capacity: "", power: "", warranty: "" });
    return NextResponse.json({ faqs: localFaqs, source: "fallback" });
  }
}
