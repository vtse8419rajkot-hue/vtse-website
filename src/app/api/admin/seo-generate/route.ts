import { NextResponse } from "next/server";

import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const maxDuration = 60;

const PAGES = [
  { pageKey: "home", pageName: "Home", context: "VTSE homepage - commercial kitchen equipment manufacturer in Rajkot, India. ISO 9001:2015, 25+ years, 500+ machines." },
  { pageKey: "products", pageName: "Products", context: "55+ commercial kitchen and food processing machines catalog. SS 304, warranty, free installation." },
  { pageKey: "about", pageName: "About Us", context: "About Vishvakarma Techno Steel Equipments - manufacturer in Rajkot since 2000, ISO certified." },
  { pageKey: "contact", pageName: "Contact", context: "Contact VTSE for kitchen equipment. Phone +91 99985 28142, Rajkot Gujarat India." },
  { pageKey: "blog", pageName: "Blog", context: "VTSE blog - buying guides and insights for commercial kitchen equipment." },
  { pageKey: "clients", pageName: "Clients", context: "VTSE valued clients - 500+ businesses across India using our kitchen equipment." },
  { pageKey: "reviews", pageName: "Reviews", context: "Customer reviews and testimonials for VTSE commercial kitchen equipment." },
];

export async function POST() {
  let zai;
  try {
    zai = await ZAI.create();
  } catch {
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
      return NextResponse.json({ error: "AI not configured" }, { status: 500 });
    }
  }

  const results = [];
  for (const page of PAGES) {
    try {
      const completion = await zai.chat.completions.create({
        model: "glm-4-flash",
        messages: [
          {
            role: "system",
            content: "You are an SEO expert. Generate SEO metadata in JSON format with fields: seoTitle (max 60 chars), metaDescription (max 160 chars), focusKeyword (2-3 words). Return ONLY valid JSON.",
          },
          { role: "user", content: `Generate SEO for this page:\n${page.pageName}: ${page.context}` },
        ],
        temperature: 0.5,
        max_tokens: 200,
        thinking: { type: "disabled" },
      } as any);

      const content = (completion as any)?.choices?.[0]?.message?.content || "";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

      const existing = await db.seoSetting.findFirst({ where: { pageKey: page.pageKey } });
      const data = {
        pageKey: page.pageKey,
        pageName: page.pageName,
        seoTitle: parsed.seoTitle || `${page.pageName} | VTSE`,
        metaDescription: parsed.metaDescription || page.context,
        focusKeyword: parsed.focusKeyword || "vtse kitchen equipment",
      };
      if (existing) {
        await db.seoSetting.update({ where: { id: existing.id }, data });
      } else {
        await db.seoSetting.create({ data });
      }
      results.push(page.pageKey);
    } catch (e) {
      console.error(`SEO gen failed for ${page.pageKey}:`, e);
    }
  }

  notifyAdminUpdate("seo");
  return NextResponse.json({ ok: true, generated: results });
}
