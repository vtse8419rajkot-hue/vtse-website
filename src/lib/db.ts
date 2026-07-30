import "server-only";
import { createClient, type Client } from "@libsql/client";

/**
 * Custom libsql wrapper that mimics Prisma's API.
 * Supports local SQLite (file:) and Turso (libsql://) via env vars.
 * Auto-generates IDs, handles JSON & boolean conversions.
 */

// Stable local database path — the sandbox regenerates .env on restart which
// resets DATABASE_URL to the scaffold's custom.db. Always use vtse.db for local
// dev so our schema/data persist. Turso is used in production via TURSO_* env.
const LOCAL_DB_PATH = "file:/home/z/my-project/db/vtse.db";

function getClient(): Client {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  const tursoToken = process.env.TURSO_AUTH_TOKEN;

  // PRODUCTION (Vercel): Always prefer Turso when configured.
  // This is critical because Vercel's build server has no local file system.
  if (tursoUrl && tursoToken && tursoUrl.startsWith("libsql:")) {
    return createClient({ url: tursoUrl, authToken: tursoToken });
  }

  // DEVELOPMENT (local sandbox): use local SQLite file
  return createClient({ url: LOCAL_DB_PATH });
}

const client = getClient();

// Schema SQL embedded directly (no file read) — works in production/standalone
// where the prisma/ folder may not be accessible.
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS "Admin" ("id" TEXT PRIMARY KEY, "name" TEXT, "email" TEXT UNIQUE, "passwordHash" TEXT, "accessCode" TEXT, "last_login_at" INTEGER, "last_login_ip" TEXT);
CREATE TABLE IF NOT EXISTS "Category" ("id" TEXT PRIMARY KEY, "name" TEXT, "description" TEXT, "icon" TEXT, "color" TEXT, "logoUrl" TEXT, "parentCategoryId" TEXT);
CREATE TABLE IF NOT EXISTS "Product" ("id" TEXT PRIMARY KEY, "name" TEXT, "model" TEXT, "shortDesc" TEXT, "fullDesc" TEXT, "mainCategoryId" TEXT, "subcategoryId" TEXT, "images" TEXT, "arImages" TEXT, "youtubeUrl" TEXT, "videoUrl" TEXT, "techSpecs" TEXT, "keyFeatures" TEXT, "capacity" TEXT, "weight" TEXT, "dimensions" TEXT, "power" TEXT, "warranty" TEXT, "brochureUrl" TEXT, "stockStatus" TEXT, "badge" TEXT, "featured" INTEGER DEFAULT 0, "active" INTEGER DEFAULT 1, "viewCount" INTEGER DEFAULT 0, "rating" REAL DEFAULT 4.5, "seoHashtags" TEXT, "relatedFrom" TEXT, "relatedTo" TEXT);
CREATE TABLE IF NOT EXISTS "RelatedProduct" ("id" TEXT PRIMARY KEY, "productId" TEXT, "relatedId" TEXT);
CREATE TABLE IF NOT EXISTS "SiteContent" ("id" TEXT PRIMARY KEY, "sectionAlignments" TEXT);
CREATE TABLE IF NOT EXISTS "CustomSection" ("id" TEXT PRIMARY KEY, "title" TEXT, "subtitle" TEXT, "content" TEXT, "image" TEXT, "imagePosition" TEXT, "bgStyle" TEXT, "layout" TEXT, "insertAfter" TEXT, "position" INTEGER DEFAULT 0, "active" INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS "Faq" ("id" TEXT PRIMARY KEY, "question" TEXT, "answer" TEXT, "category" TEXT, "order" INTEGER DEFAULT 0, "active" INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS "Review" ("id" TEXT PRIMARY KEY, "customerName" TEXT, "companyName" TEXT, "rating" INTEGER, "displayRating" INTEGER, "reviewText" TEXT, "email" TEXT, "mobile" TEXT, "city" TEXT, "approved" INTEGER DEFAULT 0, "source" TEXT);
CREATE TABLE IF NOT EXISTS "CartRequest" ("id" TEXT PRIMARY KEY, "customerName" TEXT, "companyName" TEXT, "mobile" TEXT, "email" TEXT, "gstNumber" TEXT, "items" TEXT, "totalItems" INTEGER, "status" TEXT DEFAULT 'pending', "adminNotes" TEXT);
CREATE TABLE IF NOT EXISTS "SocialPost" ("id" TEXT PRIMARY KEY, "platform" TEXT, "caption" TEXT, "imageUrl" TEXT, "scheduledAt" INTEGER, "postedAt" INTEGER, "status" TEXT);
CREATE TABLE IF NOT EXISTS "SeoSetting" ("id" TEXT PRIMARY KEY, "pageKey" TEXT UNIQUE, "pageName" TEXT, "seoTitle" TEXT, "metaDescription" TEXT, "focusKeyword" TEXT, "canonicalUrl" TEXT, "robotsIndex" INTEGER DEFAULT 1, "robotsFollow" INTEGER DEFAULT 1, "ogTitle" TEXT, "ogDescription" TEXT, "ogImage" TEXT, "twitterCard" TEXT, "twitterTitle" TEXT, "twitterDescription" TEXT, "slug" TEXT, "ga4Id" TEXT, "gtmId" TEXT, "searchConsoleVerification" TEXT, "bingVerification" TEXT, "fbPixelId" TEXT, "faqSchema" TEXT);
CREATE TABLE IF NOT EXISTS "Redirect" ("id" TEXT PRIMARY KEY, "fromUrl" TEXT, "toUrl" TEXT, "redirectType" TEXT, "active" INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS "Blog" ("id" TEXT PRIMARY KEY, "title" TEXT, "subtitle" TEXT, "excerpt" TEXT, "content" TEXT, "images" TEXT, "videoUrl" TEXT, "youtubeUrl" TEXT, "machineName" TEXT, "machineModel" TEXT, "specs" TEXT, "features" TEXT, "author" TEXT, "tags" TEXT, "featured" INTEGER DEFAULT 0, "active" INTEGER DEFAULT 1, "viewCount" INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS "Client" ("id" TEXT PRIMARY KEY, "companyName" TEXT, "logo" TEXT, "shortDesc" TEXT, "fullDesc" TEXT, "website" TEXT, "industry" TEXT, "location" TEXT, "established" TEXT, "testimonial" TEXT, "order" INTEGER DEFAULT 0, "active" INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS "SocialLink" ("id" TEXT PRIMARY KEY, "platform" TEXT, "url" TEXT, "icon" TEXT, "color" TEXT, "active" INTEGER DEFAULT 1, "order" INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS "AITraining" ("id" TEXT PRIMARY KEY, "question" TEXT, "answer" TEXT, "language" TEXT, "keywords" TEXT, "active" INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS "Certificate" ("id" TEXT PRIMARY KEY, "title" TEXT, "description" TEXT, "image" TEXT, "issuer" TEXT, "date" TEXT, "order" INTEGER DEFAULT 0, "active" INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS "FooterContact" ("id" TEXT PRIMARY KEY, "name" TEXT, "phone" TEXT, "role" TEXT, "whatsappNumber" TEXT, "email" TEXT, "active" INTEGER DEFAULT 1, "order" INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS "QuoteRequest" ("id" TEXT PRIMARY KEY, "name" TEXT, "company" TEXT, "email" TEXT, "mobile" TEXT, "gst" TEXT, "city" TEXT, "message" TEXT, "productId" TEXT, "status" TEXT DEFAULT 'pending');
`;

// Auto-ensure schema exists on first use (defensive against DB resets)
let schemaEnsured = false;
let schemaEnsuring: Promise<void> | null = null;
export async function ensureSchema() {
  if (schemaEnsured) return;
  // Prevent concurrent schema creation
  if (schemaEnsuring) return schemaEnsuring;
  schemaEnsuring = (async () => {
    try {
      const statements = SCHEMA_SQL.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        await client.execute(stmt + ";");
      }
      schemaEnsured = true;
    } catch (e) {
      // Reset so next request can retry
      schemaEnsuring = null;
      // Log but don't throw — queries will surface the real error
      console.error("Schema creation failed:", e);
    }
  })();
  return schemaEnsuring;
}

// ---- Field metadata per model ----
// jsonFields: stored as TEXT but represent JSON arrays/objects
// boolFields: stored as 0/1
const MODEL_META: Record<string, { jsonFields: string[]; boolFields: string[] }> = {
  Admin: { jsonFields: [], boolFields: [] },
  Category: { jsonFields: [], boolFields: [] },
  Product: {
    jsonFields: ["images", "arImages", "techSpecs", "keyFeatures", "seoHashtags"],
    boolFields: ["featured", "active"],
  },
  RelatedProduct: { jsonFields: [], boolFields: [] },
  SiteContent: { jsonFields: ["sectionAlignments"], boolFields: [] },
  CustomSection: { jsonFields: [], boolFields: ["active"] },
  Faq: { jsonFields: [], boolFields: ["active"] },
  Review: { jsonFields: [], boolFields: ["approved"] },
  CartRequest: { jsonFields: ["items"], boolFields: [] },
  SocialPost: { jsonFields: [], boolFields: [] },
  SeoSetting: { jsonFields: ["faqSchema"], boolFields: ["robotsIndex", "robotsFollow"] },
  Redirect: { jsonFields: [], boolFields: ["active"] },
  Blog: {
    jsonFields: ["images", "specs", "features", "tags"],
    boolFields: ["featured", "active"],
  },
  Client: { jsonFields: [], boolFields: ["active"] },
  SocialLink: { jsonFields: [], boolFields: ["active"] },
  AITraining: { jsonFields: [], boolFields: ["active"] },
  Certificate: { jsonFields: [], boolFields: ["active"] },
  FooterContact: { jsonFields: [], boolFields: ["active"] },
  QuoteRequest: { jsonFields: [], boolFields: [] },
};

export function genId(): string {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 10)
  );
}

type WhereValue =
  | string
  | number
  | boolean
  | null
  | { contains?: string; in?: (string | number)[]; gte?: number; lte?: number; gt?: number; lt?: number; not?: string | number };
type Where = Record<string, WhereValue | { AND?: Where[]; OR?: Where[] }>;

function buildWhere(where: Where | undefined, meta: { jsonFields: string[]; boolFields: string[] }): { sql: string; args: any[] } {
  if (!where || Object.keys(where).length === 0) return { sql: "", args: [] };
  const parts: string[] = [];
  const args: any[] = [];
  for (const [key, value] of Object.entries(where)) {
    if (key === "AND" && Array.isArray(value)) {
      const subs = value.map((v: Where) => buildWhere(v, meta));
      const subParts = subs.filter((s) => s.sql).map((s) => `(${s.sql})`);
      if (subParts.length) parts.push(`(${subParts.join(" AND ")})`);
      subs.forEach((s) => args.push(...s.args));
      continue;
    }
    if (key === "OR" && Array.isArray(value)) {
      const subs = value.map((v: Where) => buildWhere(v, meta));
      const subParts = subs.filter((s) => s.sql).map((s) => `(${s.sql})`);
      if (subParts.length) parts.push(`(${subParts.join(" OR ")})`);
      subs.forEach((s) => args.push(...s.args));
      continue;
    }
    if (value === null) {
      parts.push(`"${key}" IS NULL`);
      continue;
    }
    if (typeof value === "object") {
      const v = value as any;
      if (v.contains !== undefined) {
        parts.push(`LOWER("${key}") LIKE ?`);
        args.push(`%${String(v.contains).toLowerCase()}%`);
      } else if (v.in !== undefined) {
        if (v.in.length === 0) {
          parts.push("1=0");
        } else {
          parts.push(`"${key}" IN (${v.in.map(() => "?").join(",")})`);
          v.in.forEach((x: any) => args.push(x));
        }
      } else if (v.gte !== undefined) {
        parts.push(`"${key}" >= ?`);
        args.push(v.gte);
      } else if (v.lte !== undefined) {
        parts.push(`"${key}" <= ?`);
        args.push(v.lte);
      } else if (v.gt !== undefined) {
        parts.push(`"${key}" > ?`);
        args.push(v.gt);
      } else if (v.lt !== undefined) {
        parts.push(`"${key}" < ?`);
        args.push(v.lt);
      } else if (v.not !== undefined) {
        parts.push(`"${key}" != ?`);
        args.push(v.not);
      }
      continue;
    }
    if (typeof value === "boolean") {
      parts.push(`"${key}" = ?`);
      args.push(value ? 1 : 0);
      continue;
    }
    parts.push(`"${key}" = ?`);
    args.push(value);
  }
  return { sql: parts.join(" AND "), args };
}

function buildOrderBy(orderBy: Record<string, "asc" | "desc"> | undefined): string {
  if (!orderBy) return "";
  const parts = Object.entries(orderBy).map(([k, dir]) => `"${k}" ${dir.toUpperCase()}`);
  return parts.length ? `ORDER BY ${parts.join(", ")}` : "";
}

function deserializeRow(row: Record<string, any>, meta: { jsonFields: string[]; boolFields: string[] }): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [key, val] of Object.entries(row)) {
    if (meta.jsonFields.includes(key) && typeof val === "string") {
      try {
        out[key] = JSON.parse(val);
      } catch {
        out[key] = [];
      }
    } else if (meta.boolFields.includes(key) && val !== null) {
      out[key] = val === 1 || val === true || val === "1" || val === "true";
    } else {
      out[key] = val;
    }
  }
  return out;
}

function serializeValue(field: string, value: any, meta: { jsonFields: string[]; boolFields: string[] }): any {
  if (meta.jsonFields.includes(field) && value !== null && value !== undefined) {
    return typeof value === "string" ? value : JSON.stringify(value);
  }
  if (meta.boolFields.includes(field) && typeof value === "boolean") {
    return value ? 1 : 0;
  }
  return value;
}

interface ModelDelegate {
  findMany(opts?: { where?: Where; orderBy?: Record<string, "asc" | "desc">; take?: number; skip?: number }): Promise<any[]>;
  findFirst(opts?: { where?: Where; orderBy?: Record<string, "asc" | "desc"> }): Promise<any | null>;
  findUnique(opts: { where: Record<string, any> }): Promise<any | null>;
  count(opts?: { where?: Where }): Promise<number>;
  create(opts: { data: Record<string, any> }): Promise<any>;
  update(opts: { where: Record<string, any>; data: Record<string, any> }): Promise<any>;
  upsert(opts: { where: Record<string, any>; create: Record<string, any>; update: Record<string, any> }): Promise<any>;
  delete(opts: { where: Record<string, any> }): Promise<any>;
  deleteMany(opts?: { where?: Where }): Promise<{ count: number }>;
}

function makeModel(name: string): ModelDelegate {
  const meta = MODEL_META[name] || { jsonFields: [], boolFields: [] };
  const table = name;

  return {
    async findMany(opts) {
      await ensureSchema();
      const where = buildWhere(opts?.where, meta);
      const orderBy = buildOrderBy(opts?.orderBy);
      let sql = `SELECT * FROM "${table}"`;
      if (where.sql) sql += ` WHERE ${where.sql}`;
      if (orderBy) sql += ` ${orderBy}`;
      if (opts?.take) sql += ` LIMIT ${Number(opts.take)}`;
      if (opts?.skip) sql += ` OFFSET ${Number(opts.skip)}`;
      const res = await client.execute({ sql, args: where.args });
      return res.rows.map((r) => deserializeRow(r as any, meta));
    },
    async findFirst(opts) {
      await ensureSchema();
      const where = buildWhere(opts?.where, meta);
      const orderBy = buildOrderBy(opts?.orderBy);
      let sql = `SELECT * FROM "${table}"`;
      if (where.sql) sql += ` WHERE ${where.sql}`;
      if (orderBy) sql += ` ${orderBy}`;
      sql += ` LIMIT 1`;
      const res = await client.execute({ sql, args: where.args });
      const row = res.rows[0];
      return row ? deserializeRow(row as any, meta) : null;
    },
    async findUnique(opts) {
      await ensureSchema();
      const keys = Object.keys(opts.where);
      const where = buildWhere(opts.where as Where, meta);
      const sql = `SELECT * FROM "${table}" WHERE ${where.sql} LIMIT 1`;
      const res = await client.execute({ sql, args: where.args });
      const row = res.rows[0];
      return row ? deserializeRow(row as any, meta) : null;
    },
    async count(opts) {
      await ensureSchema();
      const where = buildWhere(opts?.where, meta);
      let sql = `SELECT COUNT(*) as c FROM "${table}"`;
      if (where.sql) sql += ` WHERE ${where.sql}`;
      const res = await client.execute({ sql, args: where.args });
      return Number((res.rows[0] as any)?.c ?? 0);
    },
    async create(opts) {
      await ensureSchema();
      const data = { ...opts.data };
      if (!data.id) data.id = genId();
      const keys = Object.keys(data);
      const vals = keys.map((k) => serializeValue(k, data[k], meta));
      const sql = `INSERT INTO "${table}" (${keys.map((k) => `"${k}"`).join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`;
      await client.execute({ sql, args: vals as any[] });
      return this.findUnique({ where: { id: data.id } });
    },
    async update(opts) {
      const where = buildWhere(opts.where as Where, meta);
      const data = opts.data;
      const keys = Object.keys(data).filter((k) => k !== "id");
      if (keys.length === 0 || !where.sql) {
        return this.findUnique({ where: opts.where });
      }
      const setSql = keys.map((k) => `"${k}" = ?`).join(", ");
      const vals = keys.map((k) => serializeValue(k, data[k], meta));
      const sql = `UPDATE "${table}" SET ${setSql} WHERE ${where.sql}`;
      await client.execute({ sql, args: [...vals, ...where.args] as any[] });
      return this.findUnique({ where: opts.where });
    },
    async upsert(opts) {
      const existing = await this.findUnique({ where: opts.where });
      if (existing) return this.update({ where: opts.where, data: opts.update });
      return this.create({ data: opts.create });
    },
    async delete(opts) {
      const existing = await this.findUnique({ where: opts.where });
      const where = buildWhere(opts.where as Where, meta);
      if (where.sql) {
        const sql = `DELETE FROM "${table}" WHERE ${where.sql}`;
        await client.execute({ sql, args: where.args });
      }
      return existing;
    },
    async deleteMany(opts) {
      const where = buildWhere(opts?.where, meta);
      let sql = `DELETE FROM "${table}"`;
      if (where.sql) sql += ` WHERE ${where.sql}`;
      const res = await client.execute({ sql, args: where.args });
      return { count: Number((res as any).rowsAffected ?? 0) };
    },
  };
}

export const db = {
  admin: makeModel("Admin"),
  category: makeModel("Category"),
  product: makeModel("Product"),
  relatedProduct: makeModel("RelatedProduct"),
  siteContent: makeModel("SiteContent"),
  customSection: makeModel("CustomSection"),
  faq: makeModel("Faq"),
  review: makeModel("Review"),
  cartRequest: makeModel("CartRequest"),
  socialPost: makeModel("SocialPost"),
  seoSetting: makeModel("SeoSetting"),
  redirect: makeModel("Redirect"),
  blog: makeModel("Blog"),
  client: makeModel("Client"),
  socialLink: makeModel("SocialLink"),
  aiTraining: makeModel("AITraining"),
  certificate: makeModel("Certificate"),
  footerContact: makeModel("FooterContact"),
  quoteRequest: makeModel("QuoteRequest"),
  async $queryRaw(sql: string, ...args: any[]) {
    const res = await client.execute({ sql, args });
    return res.rows as any[];
  },
  async $executeRaw(sql: string, ...args: any[]) {
    const res = await client.execute({ sql, args });
    return Number((res as any).rowsAffected ?? 0);
  },
  async $transaction(fn: (tx: typeof db) => Promise<any>) {
    client.execute("BEGIN");
    try {
      const result = await fn(db);
      client.execute("COMMIT");
      return result;
    } catch (e) {
      client.execute("ROLLBACK");
      throw e;
    }
  },
  get $client() {
    return client;
  },
};

export type DB = typeof db;
