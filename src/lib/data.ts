import "server-only";
import { db } from "@/lib/db";
import { runFullSeed } from "@/lib/seed-data";

// In-memory store for IP-based view deduplication (24-hour window)
// Key: `${productId}:${ip}`, Value: timestamp of last view
// Resets on server restart — acceptable for view count approximation
const viewDedupeMap = new Map<string, number>();

// Auto-seed: if the Product table is empty, run the FULL embedded seed.
// Works in both dev and production (Vercel/Turso) — no external scripts needed.
let autoSeedChecked = false;
let autoSeeding: Promise<void> | null = null;

export async function ensureSeeded() {
  if (autoSeedChecked) return;
  if (autoSeeding) return autoSeeding;
  autoSeeding = (async () => {
    try {
      const count = await db.product.count();
      if (count === 0) {
        console.log("Database empty — running full embedded seed (55 products, categories, etc.)...");
        await runFullSeed();
        console.log("Full seed completed.");
      }
      autoSeedChecked = true;
    } catch (e) {
      autoSeeding = null;
      console.error("Auto-seed failed:", e);
    }
  })();
  return autoSeeding;
}

export async function getMainCategories() {
  await ensureSeeded();
  // Main categories have parentCategoryId as NULL or empty string
  const all = await db.category.findMany({ orderBy: { name: "asc" } });
  return all.filter((c: any) => !c.parentCategoryId || c.parentCategoryId === "" || c.parentCategoryId === null);
}

export async function getSubCategories(mainId: string) {
  return db.category.findMany({
    where: { parentCategoryId: mainId },
    orderBy: { name: "asc" },
  });
}

export async function getAllCategories() {
  await ensureSeeded();
  return db.category.findMany({ orderBy: { name: "asc" } });
}

export async function getProducts(opts?: { featured?: boolean; take?: number; subcategoryId?: string; subcategoryIds?: string[]; mainCategoryId?: string }) {
  await ensureSeeded();
  const where: Record<string, unknown> = { active: true };
  if (opts?.featured) where.featured = true;
  if (opts?.subcategoryId) where.subcategoryId = opts.subcategoryId;
  if (opts?.subcategoryIds && opts.subcategoryIds.length > 0) where.subcategoryId = { in: opts.subcategoryIds };
  if (opts?.mainCategoryId) where.mainCategoryId = opts.mainCategoryId;
  return db.product.findMany({
    where,
    orderBy: { featured: "desc" },
    take: opts?.take,
  });
}

export async function getProductById(id: string) {
  await ensureSeeded();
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
  // OPTIMIZED: Single query with `in` clause instead of N+1 Promise.all
  let items: any[] = [];
  if (ids.size > 0) {
    items = await db.product.findMany({
      where: { id: { in: Array.from(ids) }, active: true },
      take: 4,
    });
  }
  // Fallback: same subcategory
  if (items.length < 4) {
    const existingIds = new Set([productId, ...items.map((p) => p.id)]);
    const sameSub = await db.product.findMany({
      where: { subcategoryId, active: true, id: { not: productId } as any },
      take: 4 - items.length,
    });
    items = [...items, ...sameSub.filter((p) => !existingIds.has(p.id))];
  }
  return items.slice(0, 4);
}

export async function incrementViewCount(id: string, opts?: { userAgent?: string; ip?: string }) {
  try {
    const ua = (opts?.userAgent || "").toLowerCase();

    // Bot/crawler filter — don't count search engine bots, social previewers, or monitoring tools
    const botPatterns = [
      "googlebot", "bingbot", "yandexbot", "baiduspider", "duckduckbot",
      "slurp", "facebookexternalhit", "twitterbot", "linkedinbot",
      "whatsapp", "telegrambot", "applebot", "petalbot", "semrushbot",
      "ahrefsbot", "mj12bot", "dotbot", "bot/", "crawler", "spider",
      "preview", "fetcher", "scanner", "uptime", "pingdom", "gtmetrix",
      "pagespeed", "lighthouse", "headless", "phantom", "selenium",
    ];
    if (botPatterns.some((p) => ua.includes(p))) return;

    // IP dedupe — same IP within 24 hours = 1 view (in-memory store, resets on server restart)
    const ip = opts?.ip || "unknown";
    const dedupeKey = `${id}:${ip}`;
    const now = Date.now();
    const lastView = viewDedupeMap.get(dedupeKey);
    if (lastView && now - lastView < 24 * 60 * 60 * 1000) {
      // Same IP viewed this product within 24h — skip increment
      return;
    }
    viewDedupeMap.set(dedupeKey, now);

    // Clean up old entries every 1000 views (prevent memory leak)
    if (viewDedupeMap.size > 5000) {
      const cutoff = now - 24 * 60 * 60 * 1000;
      for (const [k, t] of viewDedupeMap.entries()) {
        if (t < cutoff) viewDedupeMap.delete(k);
      }
    }

    await db.$executeRaw(`UPDATE "Product" SET "viewCount" = "viewCount" + 1 WHERE id = ?`, id);
  } catch {
    /* noop */
  }
}

export async function getFaqs() {
  await ensureSeeded();
  return db.faq.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getCertificates() {
  await ensureSeeded();
  return db.certificate.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getClients() {
  await ensureSeeded();
  return db.client.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getApprovedReviews() {
  await ensureSeeded();
  return db.review.findMany({
    where: { approved: true },
    orderBy: { rating: "desc" },
  });
}

export async function getBlogs(opts?: { take?: number }) {
  await ensureSeeded();
  return db.blog.findMany({
    where: { active: true },
    orderBy: { id: "desc" },
    take: opts?.take,
  });
}

export async function getSocialLinks() {
  await ensureSeeded();
  return db.socialLink.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });
}

export async function getFooterContacts() {
  await ensureSeeded();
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
