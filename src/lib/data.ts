import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

// Auto-seed: if the Product table is empty, populate the database with default
// data (admin, categories, products, FAQs, etc.). Embedded directly so it works
// in production/standalone mode where the seed script may not be accessible.
let autoSeedChecked = false;
let autoSeeding: Promise<void> | null = null;

async function ensureSeeded() {
  if (autoSeedChecked) return;
  if (autoSeeding) return autoSeeding;
  autoSeeding = (async () => {
    try {
      const count = await db.product.count();
      if (count === 0) {
        await runEmbeddedSeed();
      }
      autoSeedChecked = true;
    } catch (e) {
      autoSeeding = null;
      console.error("Auto-seed failed:", e);
    }
  })();
  return autoSeeding;
}

// Minimal embedded seed — creates admin + 2 main categories so the site works.
// Full 55-product seed runs via scripts/seed.ts in dev mode.
async function runEmbeddedSeed() {
  // Admin
  const passwordHash = bcrypt.hashSync("VTSE@admin2024", 12);
  await db.admin.upsert({
    where: { id: "admin-1" },
    create: { id: "admin-1", name: "VTSE Admin", email: "admin@vtse.in", passwordHash, accessCode: "VTSE-2024-VISHVAKARMA" },
    update: {},
  });

  // Main categories
  await db.category.upsert({
    where: { id: "cat-commercial-kitchen" },
    create: { id: "cat-commercial-kitchen", name: "Commercial Kitchen Equipments", description: "Complete range of commercial kitchen equipments manufactured in SS 304.", icon: "CookingPot", color: "teal", parentCategoryId: "" },
    update: {},
  });
  await db.category.upsert({
    where: { id: "cat-food-processing" },
    create: { id: "cat-food-processing", name: "Food Processing Machinery", description: "Industrial food processing machines for namkeen, snacks, and more.", icon: "Factory", color: "emerald", parentCategoryId: "" },
    update: {},
  });

  // Footer contacts
  await db.footerContact.upsert({
    where: { id: "fc-1" },
    create: { id: "fc-1", name: "Jatin", phone: "+91 6354441616", role: "Export Inquiry", whatsappNumber: "916354441616", email: "export@vtse.in", active: 1, order: 0 },
    update: {},
  });
  await db.footerContact.upsert({
    where: { id: "fc-2" },
    create: { id: "fc-2", name: "VTSE Sales", phone: "+91 99985 28142", role: "Sales Inquiry", whatsappNumber: "919998528142", email: "sales@vtse.in", active: 1, order: 1 },
    update: {},
  });

  // Social links
  const socials = [
    { id: "soc-1", platform: "Instagram", url: "https://www.instagram.com/vishvakarma_techno_steel_india", icon: "Instagram", color: "#E1306C", active: 1, order: 0 },
    { id: "soc-2", platform: "YouTube", url: "https://youtube.com/@vishvakarmatechnosteel_india", icon: "Youtube", color: "#FF0000", active: 1, order: 1 },
    { id: "soc-3", platform: "Facebook", url: "https://www.facebook.com/VishvakarmaTechnoSteelEquipments/", icon: "Facebook", color: "#1877F2", active: 1, order: 2 },
    { id: "soc-4", platform: "LinkedIn", url: "https://www.linkedin.com/in/kksiddhpura", icon: "Linkedin", color: "#0A66C2", active: 1, order: 3 },
    { id: "soc-5", platform: "WhatsApp", url: "https://wa.me/919998528142", icon: "MessageCircle", color: "#25D366", active: 1, order: 4 },
  ];
  for (const s of socials) {
    await db.socialLink.upsert({ where: { id: s.id }, create: s, update: {} });
  }

  // In dev mode, also try running the full seed script for 55 products
  if (process.env.NODE_ENV !== "production") {
    try {
      const { exec } = await import("child_process");
      const { promisify } = await import("util");
      await promisify(exec)("bun run scripts/seed.ts", { cwd: process.cwd() });
    } catch {
      // Full seed failed — minimal seed above is enough for site to work
    }
  }
}

export async function getMainCategories() {
  await ensureSeeded();
  return db.category.findMany({
    where: { parentCategoryId: "" },
    orderBy: { name: "asc" },
  });
}

export async function getSubCategories(mainId: string) {
  return db.category.findMany({
    where: { parentCategoryId: mainId },
    orderBy: { name: "asc" },
  });
}

export async function getAllCategories() {
  return db.category.findMany({ orderBy: { name: "asc" } });
}

export async function getProducts(opts?: { featured?: boolean; take?: number; subcategoryId?: string; mainCategoryId?: string }) {
  const where: Record<string, unknown> = { active: true };
  if (opts?.featured) where.featured = true;
  if (opts?.subcategoryId) where.subcategoryId = opts.subcategoryId;
  if (opts?.mainCategoryId) where.mainCategoryId = opts.mainCategoryId;
  return db.product.findMany({
    where,
    orderBy: { featured: "desc" },
    take: opts?.take,
  });
}

export async function getProductById(id: string) {
  return db.product.findUnique({ where: { id } });
}

export async function getRelatedProducts(productId: string, subcategoryId: string) {
  const related = await db.relatedProduct.findMany({
    where: { OR: [{ productId }, { relatedId: productId }] },
  });
  const ids = new Set<string>();
  related.forEach((r) => {
    if (r.productId === productId) ids.add(r.relatedId);
    if (r.relatedId === productId) ids.add(r.productId);
  });
  let items = await Promise.all(Array.from(ids).map((id) => db.product.findUnique({ where: { id } })));
  items = items.filter(Boolean);
  // Fallback: same subcategory
  if (items.length < 4) {
    const sameSub = await db.product.findMany({
      where: { subcategoryId, active: true, id: { not: productId } as any },
      take: 4,
    });
    items = [...items, ...sameSub].slice(0, 4);
  }
  return items.slice(0, 4);
}

export async function incrementViewCount(id: string) {
  try {
    await db.$executeRaw(`UPDATE "Product" SET "viewCount" = "viewCount" + 1 WHERE id = ?`, id);
  } catch {
    /* noop */
  }
}

export async function getFaqs() {
  return db.faq.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getCertificates() {
  return db.certificate.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getClients() {
  return db.client.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getApprovedReviews() {
  return db.review.findMany({
    where: { approved: true },
    orderBy: { rating: "desc" },
  });
}

export async function getBlogs(opts?: { take?: number }) {
  return db.blog.findMany({
    where: { active: true },
    orderBy: { id: "desc" },
    take: opts?.take,
  });
}

export async function getSocialLinks() {
  return db.socialLink.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getFooterContacts() {
  return db.footerContact.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getSiteContent() {
  return db.siteContent.findUnique({ where: { id: "content-1" } });
}

export async function getCustomSections() {
  return db.customSection.findMany({
    where: { active: true },
    orderBy: { position: "asc" },
  });
}

export async function getDashboardStats() {
  const [total, featured, categories, inStock, blogs, reviews, clients, quotes] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { featured: true } }),
    db.category.count({ where: { parentCategoryId: "" } }),
    db.product.count({ where: { stockStatus: "In Stock" } }),
    db.blog.count(),
    db.review.count({ where: { approved: true } }),
    db.client.count(),
    db.quoteRequest.count(),
  ]);
  return { total, featured, categories, inStock, blogs, reviews, clients, quotes };
}

export async function getAITraining() {
  return db.aiTraining.findMany({ where: { active: true } });
}

export async function getSeoSettings() {
  const rows = await db.seoSetting.findMany({});
  const map: Record<string, any> = {};
  rows.forEach((r) => { map[r.pageKey] = r; });
  return map;
}
