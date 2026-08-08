import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

/**
 * Auto-Blog Generator
 *
 * Generates a professional blog post from a product's data using GLM-4.
 * Falls back to a template-based local generator if AI is unavailable.
 * The generated blog is saved to the Blog table and auto-published (active: 1).
 */

async function getZai() {
  try {
    return await ZAI.create();
  } catch {
    try {
      const { readFileSync } = await import("fs");
      const { join } = await import("path");
      const paths = [join(process.cwd(), ".z-ai-config"), "/etc/.z-ai-config"];
      let config: any = null;
      for (const p of paths) {
        try {
          const s = readFileSync(p, "utf-8");
          config = JSON.parse(s);
          if (config.baseUrl && config.apiKey) break;
        } catch {}
      }
      if (!config) return null;
      return new (ZAI as any)(config);
    } catch {
      return null;
    }
  }
}

interface ProductInput {
  id?: string;
  name: string;
  model?: string;
  shortDesc?: string;
  fullDesc?: string;
  capacity?: string;
  power?: string;
  weight?: string;
  dimensions?: string;
  warranty?: string;
  images?: string[];
  techSpecs?: [string, string][];
  keyFeatures?: string[];
  badge?: string;
}

interface GeneratedBlog {
  title: string;
  subtitle: string;
  excerpt: string;
  content: string;
  tags: string[];
  features: string[];
}

/**
 * Build a rich product context string for the LLM prompt.
 */
function buildProductContext(p: ProductInput): string {
  const lines: string[] = [];
  lines.push(`Product Name: ${p.name}`);
  if (p.model) lines.push(`Model: ${p.model}`);
  if (p.shortDesc) lines.push(`Short Description: ${p.shortDesc}`);
  if (p.fullDesc) lines.push(`Full Description: ${p.fullDesc}`);
  if (p.capacity) lines.push(`Capacity: ${p.capacity}`);
  if (p.power) lines.push(`Power: ${p.power}`);
  if (p.weight) lines.push(`Weight: ${p.weight}`);
  if (p.dimensions) lines.push(`Dimensions: ${p.dimensions}`);
  if (p.warranty) lines.push(`Warranty: ${p.warranty}`);
  if (p.badge) lines.push(`Badge: ${p.badge}`);
  if (Array.isArray(p.keyFeatures) && p.keyFeatures.length > 0) {
    lines.push(`Key Features: ${p.keyFeatures.filter(Boolean).join(", ")}`);
  }
  if (Array.isArray(p.techSpecs) && p.techSpecs.length > 0) {
    const specLines = p.techSpecs
      .filter((s) => Array.isArray(s) && s[0] && s[1])
      .map((s) => `  - ${s[0]}: ${s[1]}`);
    if (specLines.length > 0) {
      lines.push(`Technical Specifications:\n${specLines.join("\n")}`);
    }
  }
  return lines.join("\n");
}

/**
 * Generate blog content locally (fallback if AI fails).
 * Builds a professional multi-section blog post from product data.
 */
function generateLocalBlog(p: ProductInput): GeneratedBlog {
  const productName = p.name || "this machine";
  const model = p.model || "";
  const capacity = p.capacity || "varies by configuration";
  const power = p.power || "as per specification";
  const warranty = p.warranty || "1 Year";
  const features = Array.isArray(p.keyFeatures)
    ? p.keyFeatures.filter(Boolean)
    : [];

  const title = `${productName} — The Complete Commercial Solution by VTSE`;
  const subtitle = model
    ? `An in-depth look at Model ${model}: features, specifications, and why businesses choose VTSE.`
    : `An in-depth look at features, specifications, and why businesses choose VTSE.`;

  const excerpt = `Discover the ${productName}${
    model ? ` (Model ${model})` : ""
  } — engineered for commercial kitchens and food processing units. ${p.shortDesc || ""}`.trim();

  const sections: string[] = [];

  // Introduction
  sections.push(
    `The ${productName} is a premium commercial-grade machine designed and manufactured by Vishvakarma Techno Steel Equipments (VTSE). Built to meet the demanding needs of restaurants, hotels, catering businesses, and food processing units across India, this machine combines robust engineering with hygienic, food-grade construction.`
  );

  if (p.shortDesc) {
    sections.push(p.shortDesc);
  }

  // Key Features
  if (features.length > 0) {
    sections.push(
      `Key Features:\n\n${features
        .map((f) => `• ${f}`)
        .join("\n")}`
    );
  }

  // Specifications
  const specs: string[] = [];
  if (capacity) specs.push(`Capacity: ${capacity}`);
  if (power) specs.push(`Power: ${power}`);
  if (p.weight) specs.push(`Weight: ${p.weight}`);
  if (p.dimensions) specs.push(`Dimensions: ${p.dimensions}`);
  if (warranty) specs.push(`Warranty: ${warranty}`);
  if (specs.length > 0) {
    sections.push(`Technical Specifications:\n\n${specs.join("\n")}`);
  }

  // Tech specs table
  if (Array.isArray(p.techSpecs) && p.techSpecs.length > 0) {
    const validSpecs = p.techSpecs.filter(
      (s) => Array.isArray(s) && s[0] && s[1]
    );
    if (validSpecs.length > 0) {
      sections.push(
        `Additional Specifications:\n\n${validSpecs
          .map((s) => `• ${s[0]}: ${s[1]}`)
          .join("\n")}`
      );
    }
  }

  // Benefits
  sections.push(
    `Why Choose VTSE?\n\nWith over 25 years of manufacturing excellence, VTSE has established itself as a trusted name in commercial kitchen and food processing equipment. Every machine is built with SS 304 food-grade stainless steel, ensuring durability, hygiene, and compliance with international safety standards. Our ${productName} is no exception — it is engineered to deliver consistent performance even under heavy daily use.`
  );

  // Use cases
  sections.push(
    `Ideal Applications:\n\nThe ${productName} is suitable for a wide range of commercial settings, including restaurants, hotels, canteens, bakeries, sweet shops, namkeen factories, and industrial food processing units. Its versatile design accommodates both small-scale and large-scale production needs.`
  );

  // Warranty & support
  sections.push(
    `Warranty & After-Sales Support:\n\nEvery ${productName} comes with a ${warranty} manufacturer warranty. VTSE also provides free installation, on-site demo, and lifetime service support across India. Our dedicated service network ensures minimal downtime and maximum productivity for your business.`
  );

  // CTA
  sections.push(
    `Get in Touch:\n\nFor pricing, customization requests, or to place an order, contact VTSE at +91 99985 28142 or visit our website. Our team will help you select the right configuration for your business needs.`
  );

  const content = sections.join("\n\n");

  // Tags
  const tags = [
    "VTSE",
    "Commercial Kitchen",
    productName.split(" ")[0],
    model || "Industrial Equipment",
  ].filter((t, i, arr) => t && arr.indexOf(t) === i).slice(0, 5);

  return {
    title,
    subtitle,
    excerpt,
    content,
    tags,
    features: features.length > 0 ? features : [
      "SS 304 food-grade stainless steel construction",
      "Energy-efficient design",
      "Free installation and demo",
      `${warranty} manufacturer warranty`,
      "Lifetime service support",
    ],
  };
}

/**
 * Generate a professional blog post from product data using AI (GLM-4).
 * Falls back to local template-based generation if AI fails or times out.
 */
export async function generateBlogFromProduct(
  product: ProductInput
): Promise<GeneratedBlog> {
  const localBlog = generateLocalBlog(product);
  const zai = await getZai();

  if (!zai) {
    return localBlog;
  }

  try {
    const productContext = buildProductContext(product);

    const prompt = `You are a professional blog writer for a commercial kitchen equipment manufacturer named VTSE (Vishvakarma Techno Steel Equipments). Write a high-quality, SEO-optimized blog post about the product below.

Return ONLY a valid JSON object (no markdown, no code fences) with this exact shape:
{
  "title": "string — compelling, SEO-friendly, 60-80 chars",
  "subtitle": "string — one-line summary, 100-150 chars",
  "excerpt": "string — 2-3 sentence intro for blog listing, 200-300 chars",
  "content": "string — full blog post, 600-900 words, multiple paragraphs separated by \\n\\n, use 'Section Title:\\n\\n' format for sections like 'Key Features:', 'Technical Specifications:', 'Why Choose VTSE?', 'Ideal Applications:', 'Warranty & Support:', 'Get in Touch:'",
  "tags": ["string", "string", "string"] — 3-5 short tags,
  "features": ["string", "string", "string"] — 4-6 key highlight bullets
}

Guidelines:
- Professional, informative tone (not salesy)
- Mention VTSE brand naturally
- Include the product name in title and first paragraph
- Use the product's real specs (capacity, power, features)
- End with a soft call-to-action to contact VTSE
- Do NOT include images or markdown image syntax

Product details:
${productContext}`;

    const completion = await Promise.race([
      zai.chat.completions.create({
        model: "glm-4-flash",
        messages: [
          { role: "system", content: "Return only valid JSON. No markdown. No code fences." },
          { role: "user", content: prompt },
        ],
        temperature: 0.6,
        max_tokens: 2000,
        thinking: { type: "disabled" },
      } as any),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 30000)
      ),
    ]) as any;

    const content = completion?.choices?.[0]?.message?.content || "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      // Validate required fields
      if (
        parsed.title &&
        parsed.content &&
        typeof parsed.title === "string" &&
        typeof parsed.content === "string"
      ) {
        return {
          title: String(parsed.title).slice(0, 200),
          subtitle: parsed.subtitle ? String(parsed.subtitle).slice(0, 300) : localBlog.subtitle,
          excerpt: parsed.excerpt ? String(parsed.excerpt).slice(0, 500) : localBlog.excerpt,
          content: String(parsed.content),
          tags: Array.isArray(parsed.tags)
            ? parsed.tags.filter((t: any) => typeof t === "string").slice(0, 6)
            : localBlog.tags,
          features: Array.isArray(parsed.features)
            ? parsed.features.filter((f: any) => typeof f === "string").slice(0, 8)
            : localBlog.features,
        };
      }
    }
    // JSON parse failed → fall back to local
    return localBlog;
  } catch (err) {
    console.error("AI blog generation failed, using local fallback:", err);
    return localBlog;
  }
}

/**
 * Generate a blog from a product and save it to the database.
 * Auto-publishes (active: 1) so it appears on /blog immediately.
 * Returns the created blog record, or null on failure.
 */
export async function generateAndSaveBlogFromProduct(
  product: ProductInput
): Promise<{ ok: boolean; blog?: any; error?: string; source: "ai" | "local" }> {
  try {
    // Detect AI availability to report source
    const zai = await getZai();
    const source: "ai" | "local" = zai ? "ai" : "local";

    const generated = await generateBlogFromProduct(product);

    // Carry over product images + specs to the blog
    const images = Array.isArray(product.images)
      ? product.images.filter(Boolean).slice(0, 5)
      : [];
    const specs = Array.isArray(product.techSpecs)
      ? product.techSpecs
          .filter((s) => Array.isArray(s) && s[0] && s[1])
          .slice(0, 10)
      : [];

    const blog = await db.blog.create({
      data: {
        title: generated.title,
        subtitle: generated.subtitle,
        excerpt: generated.excerpt,
        content: generated.content,
        images,
        machineName: product.name || "",
        machineModel: product.model || "",
        specs: specs as any,
        features: generated.features,
        author: "VTSE Team",
        tags: generated.tags,
        featured: 0,
        active: 1,
      },
    });

    notifyAdminUpdate("blogs");
    return { ok: true, blog, source };
  } catch (err: any) {
    console.error("generateAndSaveBlogFromProduct error:", err);
    return { ok: false, error: err?.message || "Unknown error" };
  }
}
