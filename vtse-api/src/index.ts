import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { jwt } from 'hono/jwt';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════
interface Env {
  DB: D1Database;
  CORS_ORIGIN: string;
  ADMIN_JWT_SECRET: string;
}

const app = new Hono<{ Bindings: Env }>();

// ═══════════════════════════════════════════════════════════════
// CORS
// ═══════════════════════════════════════════════════════════════
app.use('*', async (c, next) => {
  const origins = (c.env.CORS_ORIGIN || '*').split(',');
  const origin = c.req.header('Origin') || '';
  const allowOrigin = origins.includes(origin) ? origin : origins[0] || '*';
  c.header('Access-Control-Allow-Origin', allowOrigin);
  c.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  c.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  c.header('Access-Control-Allow-Credentials', 'true');
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('X-XSS-Protection', '1; mode=block');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  c.header('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  if (c.req.method === 'OPTIONS') return c.text('', 204);
  await next();
});

// Rate Limiting: DISABLED for now — the in-memory map was getting stuck in a
// bad state where ALL requests returned 429, even after redeploying. This happened
// because Cloudflare Workers reuse isolates, and the rate limit counter never reset.
// TODO: Use Cloudflare's native Rate Limiting API (rules in dashboard) instead of
// in-memory maps, which are unreliable in Workers.
// const rlMap = new Map<string, {c:number; t:number}>();
// app.use('*', async (c, next) => {
//   const ip = c.req.header('cf-connecting-ip') || 'x';
//   const now = Date.now();
//   let e = rlMap.get(ip);
//   if (!e || now > e.t) { e = {c:1, t:now+60000}; rlMap.set(ip, e); } else { e.c++; }
//   if (e.c > 2000) return c.json({error:'Too many requests'}, 429);
//   await next();
// });

// Admin login rate limiting: also disabled (same issue as above)
// const alMap = new Map<string, {c:number; f:number}>();
// app.use('/api/admin/auth', async (c, next) => {
//   if (c.req.method !== 'POST') return next();
//   const ip = c.req.header('cf-connecting-ip') || 'x';
//   const now = Date.now();
//   let e = alMap.get(ip);
//   if (!e || now - e.f > 900000) { e = {c:1, f:now}; alMap.set(ip, e); } else { e.c++; }
//   if (e.c > 5) return c.json({error:'Too many login attempts. Try in 15 minutes.'}, 429);
//   await next();
// });

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════
function parseJSON(field: string, val: any): any {
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch { return []; }
  }
  return val || [];
}

function parseBool(val: any): boolean {
  return val === 1 || val === true || val === '1' || val === 'true';
}

function deserializeProduct(row: any): any {
  // relatedFrom stores comma-separated related product IDs
  const relatedIds: string[] = row.relatedFrom
    ? String(row.relatedFrom).split(',').map((s: string) => s.trim()).filter(Boolean)
    : [];
  return {
    ...row,
    images: parseJSON('images', row.images),
    techSpecs: parseJSON('techSpecs', row.techSpecs),
    keyFeatures: parseJSON('keyFeatures', row.keyFeatures),
    seoHashtags: parseJSON('seoHashtags', row.seoHashtags),
    additionalCategories: parseJSON('additionalCategories', row.additionalCategories),
    faqs: parseJSON('faqs', row.faqs),
    videos: parseJSON('videos', row.videos),
    featured: parseBool(row.featured),
    active: parseBool(row.active),
    relatedIds,
    // Never leak raw comma-string fields to the client
    relatedFrom: undefined,
    relatedTo: undefined,
  };
}

// ═══════════════════════════════════════════════════════════════
// BLOG GENERATOR — generates a professional blog post from product
// data. Tries AI (GLM-4 via ZAI SDK) first; falls back to a rich
// template if AI is unavailable or fails.
// ═══════════════════════════════════════════════════════════════

interface BlogInput {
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
  techSpecs?: any[];
  keyFeatures?: string[];
  badge?: string;
}

function buildProductContext(p: BlogInput): string {
  const lines: string[] = [];
  lines.push(`Product Name: ${p.name}`);
  if (p.model) lines.push(`Model: ${p.model}`);
  if (p.shortDesc) lines.push(`Short Description: ${p.shortDesc}`);
  if (p.fullDesc) lines.push(`Full Description: ${p.fullDesc.slice(0, 1000)}`);
  if (p.capacity) lines.push(`Capacity: ${p.capacity}`);
  if (p.power) lines.push(`Power: ${p.power}`);
  if (p.weight) lines.push(`Weight: ${p.weight}`);
  if (p.dimensions) lines.push(`Dimensions: ${p.dimensions}`);
  if (p.warranty) lines.push(`Warranty: ${p.warranty}`);
  if (p.badge) lines.push(`Badge: ${p.badge}`);
  if (Array.isArray(p.keyFeatures) && p.keyFeatures.length > 0) {
    lines.push(`Key Features: ${p.keyFeatures.filter(Boolean).join(', ')}`);
  }
  if (Array.isArray(p.techSpecs) && p.techSpecs.length > 0) {
    const specLines = p.techSpecs
      .filter((s) => {
        if (Array.isArray(s)) return s[0] && s[1];
        if (s && typeof s === 'object') return s.label && s.value;
        return false;
      })
      .map((s) => {
        const label = Array.isArray(s) ? s[0] : s.label;
        const value = Array.isArray(s) ? s[1] : s.value;
        return `  - ${label}: ${value}`;
      });
    if (specLines.length > 0) {
      lines.push(`Technical Specifications:\n${specLines.join('\n')}`);
    }
  }
  return lines.join('\n');
}

function generateLocalBlog(p: BlogInput) {
  const productName = p.name || 'this machine';
  const model = p.model || '';
  const capacity = p.capacity || 'varies by configuration';
  const power = p.power || 'as per specification';
  const warranty = p.warranty || '1 Year';
  const features = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter(Boolean) : [];

  const title = `${productName} — The Complete Commercial Solution by VTSE`;
  const subtitle = model
    ? `An in-depth look at Model ${model}: features, specifications, and why businesses choose VTSE.`
    : `An in-depth look at features, specifications, and why businesses choose VTSE.`;

  const excerpt = `Discover the ${productName}${
    model ? ` (Model ${model})` : ''
  } — engineered for commercial kitchens and food processing units. ${p.shortDesc || ''}`.trim();

  const sections: string[] = [];

  sections.push(
    `The ${productName} is a premium commercial-grade machine designed and manufactured by Vishvakarma Techno Steel Equipments (VTSE). Built to meet the demanding needs of restaurants, hotels, catering businesses, and food processing units across India, this machine combines robust engineering with hygienic, food-grade construction.`
  );

  if (p.shortDesc) sections.push(p.shortDesc);

  if (features.length > 0) {
    sections.push(`Key Features:\n\n${features.map((f) => `• ${f}`).join('\n')}`);
  }

  const specs: string[] = [];
  if (capacity) specs.push(`Capacity: ${capacity}`);
  if (power) specs.push(`Power: ${power}`);
  if (p.weight) specs.push(`Weight: ${p.weight}`);
  if (p.dimensions) specs.push(`Dimensions: ${p.dimensions}`);
  if (warranty) specs.push(`Warranty: ${warranty}`);
  if (specs.length > 0) sections.push(`Technical Specifications:\n\n${specs.join('\n')}`);

  if (Array.isArray(p.techSpecs) && p.techSpecs.length > 0) {
    const validSpecs = p.techSpecs.filter((s) => {
      if (Array.isArray(s)) return s[0] && s[1];
      if (s && typeof s === 'object') return s.label && s.value;
      return false;
    });
    if (validSpecs.length > 0) {
      sections.push(
        `Additional Specifications:\n\n${validSpecs
          .map((s) => `• ${Array.isArray(s) ? s[0] : s.label}: ${Array.isArray(s) ? s[1] : s.value}`)
          .join('\n')}`
      );
    }
  }

  sections.push(
    `Why Choose VTSE?\n\nWith over 25 years of manufacturing excellence, VTSE has established itself as a trusted name in commercial kitchen and food processing equipment. Every machine is built with SS 304 food-grade stainless steel, ensuring durability, hygiene, and compliance with international safety standards. Our ${productName} is no exception — it is engineered to deliver consistent performance even under heavy daily use.`
  );

  sections.push(
    `Ideal Applications:\n\nThe ${productName} is suitable for a wide range of commercial settings, including restaurants, hotels, canteens, bakeries, sweet shops, namkeen factories, and industrial food processing units. Its versatile design accommodates both small-scale and large-scale production needs.`
  );

  sections.push(
    `Warranty & After-Sales Support:\n\nEvery ${productName} comes with a ${warranty} manufacturer warranty. VTSE also provides free installation, on-site demo, and lifetime service support across India. Our dedicated service network ensures minimal downtime and maximum productivity for your business.`
  );

  sections.push(
    `Get in Touch:\n\nFor pricing, customization requests, or to place an order, contact VTSE at +91 99985 28142 or visit our website. Our team will help you select the right configuration for your business needs.`
  );

  const content = sections.join('\n\n');

  const tags = [
    'VTSE',
    'Commercial Kitchen',
    productName.split(' ')[0],
    model || 'Industrial Equipment',
  ].filter((t, i, arr) => t && arr.indexOf(t) === i).slice(0, 5);

  return {
    title,
    subtitle,
    excerpt,
    content,
    tags,
    features: features.length > 0 ? features : [
      'SS 304 food-grade stainless steel construction',
      'Energy-efficient design',
      'Free installation and demo',
      `${warranty} manufacturer warranty`,
      'Lifetime service support',
    ],
  };
}

async function generateBlogFromProduct(p: BlogInput): Promise<{ blog: any; source: 'ai' | 'local' }> {
  const localBlog = generateLocalBlog(p);

  try {
    const { default: ZAI } = await import('z-ai-web-dev-sdk');
    const zai = await ZAI.create();

    const productContext = buildProductContext(p);

    const prompt = `You are a professional blog writer for a commercial kitchen equipment manufacturer named VTSE (Vishvakarma Techno Steel Equipments). Write a high-quality, SEO-optimized blog post about the product below.

Return ONLY a valid JSON object (no markdown, no code fences) with this exact shape:
{
  "title": "string — compelling, SEO-friendly, 60-80 chars",
  "subtitle": "string — one-line summary, 100-150 chars",
  "excerpt": "string — 2-3 sentence intro for blog listing, 200-300 chars",
  "content": "string — full blog post, 600-900 words, multiple paragraphs separated by \\n\\n, use 'Section Title:\\n\\n' format for sections",
  "tags": ["string", "string", "string"],
  "features": ["string", "string", "string"]
}

Guidelines:
- Professional, informative tone (not salesy)
- Mention VTSE brand naturally
- Include the product name in title and first paragraph
- Use the product's real specs (capacity, power, features)
- End with a soft call-to-action to contact VTSE

Product details:
${productContext}`;

    const completion: any = await Promise.race([
      zai.chat.completions.create({
        model: 'glm-4-flash',
        messages: [
          { role: 'system', content: 'Return only valid JSON. No markdown. No code fences.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.6,
        max_tokens: 2000,
        thinking: { type: 'disabled' },
      } as any),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 30000)),
    ]);

    const content = completion?.choices?.[0]?.message?.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.title && parsed.content && typeof parsed.title === 'string' && typeof parsed.content === 'string') {
        return {
          blog: {
            title: String(parsed.title).slice(0, 200),
            subtitle: parsed.subtitle ? String(parsed.subtitle).slice(0, 300) : localBlog.subtitle,
            excerpt: parsed.excerpt ? String(parsed.excerpt).slice(0, 500) : localBlog.excerpt,
            content: String(parsed.content),
            tags: Array.isArray(parsed.tags) ? parsed.tags.filter((t: any) => typeof t === 'string').slice(0, 6) : localBlog.tags,
            features: Array.isArray(parsed.features) ? parsed.features.filter((f: any) => typeof f === 'string').slice(0, 8) : localBlog.features,
          },
          source: 'ai',
        };
      }
    }
    return { blog: localBlog, source: 'local' };
  } catch (err) {
    console.error('AI blog generation failed, using local fallback:', err);
    return { blog: localBlog, source: 'local' };
  }
}

/**
 * Generate a blog from a product and insert it into the Blog table.
 * Auto-publishes (active: 1) so it appears on /blog immediately.
 * Returns the blog ID, or null on failure.
 */
async function generateAndSaveBlog(c: any, product: BlogInput): Promise<string | null> {
  try {
    const { blog, source } = await generateBlogFromProduct(product);

    const blogId = 'blog-' + Date.now().toString(36);
    const images = Array.isArray(product.images) ? product.images.filter(Boolean).slice(0, 5) : [];
    const specs = Array.isArray(product.techSpecs)
      ? product.techSpecs
          .filter((s) => {
            if (Array.isArray(s)) return s[0] && s[1];
            if (s && typeof s === 'object') return s.label && s.value;
            return false;
          })
          .slice(0, 10)
      : [];

    await c.env.DB.prepare(
      `INSERT INTO Blog (id, title, subtitle, excerpt, content, images, machineName, machineModel, specs, features, author, tags, featured, active, viewCount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      blogId,
      blog.title,
      blog.subtitle || '',
      blog.excerpt || '',
      blog.content,
      JSON.stringify(images),
      product.name || '',
      product.model || '',
      JSON.stringify(specs),
      JSON.stringify(blog.features || []),
      'VTSE Team',
      JSON.stringify(blog.tags || []),
      0,
      1,
      0
    ).run();

    console.log(`Blog generated (${source}): ${blogId} for product ${product.id}`);
    return blogId;
  } catch (err) {
    console.error('generateAndSaveBlog error:', err);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// PUBLIC API ROUTES
// ═══════════════════════════════════════════════════════════════

// Health check
app.get('/api/health', (c) => c.json({ ok: true, ts: Date.now() }));

// Get all products (FULL — includes images, techSpecs, etc. Use /api/products/list for cards)
app.get('/api/products', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM Product WHERE active = 1 ORDER BY featured DESC, name ASC'
    ).all();
    return c.json(results.map(deserializeProduct));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Lightweight product list — only card fields, NO images (which are base64 ~180KB each).
// Returns ~200KB instead of 67MB. Product cards use /api/products/:id/image for images.
app.get('/api/products/list', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT id, name, model, shortDesc, mainCategoryId, subcategoryId, subSubCategoryId, additionalCategories, capacity, power, warranty, stockStatus, badge, featured, active, viewCount, rating, youtubeUrl, videoUrl, relatedFrom, homepageOrder, slug FROM Product WHERE active = 1 ORDER BY CASE WHEN homepageOrder > 0 THEN 0 ELSE 1 END, homepageOrder ASC, featured DESC, name ASC'
    ).all();
    return c.json(results.map((row: any) => ({
      id: row.id,
      name: row.name,
      model: row.model,
      shortDesc: row.shortDesc,
      mainCategoryId: row.mainCategoryId,
      subcategoryId: row.subcategoryId,
      subSubCategoryId: row.subSubCategoryId,
      additionalCategories: parseJSON('additionalCategories', row.additionalCategories),
      imageUrl: `/api/products/${row.id}/image`,
      images: [],
      capacity: row.capacity,
      power: row.power,
      warranty: row.warranty,
      stockStatus: row.stockStatus,
      badge: row.badge,
      featured: parseBool(row.featured),
      active: parseBool(row.active),
      viewCount: row.viewCount || 0,
      rating: row.rating || 4.5,
      youtubeUrl: row.youtubeUrl || '',
      videoUrl: row.videoUrl || '',
      homepageOrder: row.homepageOrder || 0,
      slug: row.slug || generateSlug(row.name),
      relatedIds: row.relatedFrom
        ? String(row.relatedFrom).split(',').map((s: string) => s.trim()).filter(Boolean)
        : [],
    })));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get single product by slug
app.get('/api/products/:slug', async (c) => {
  try {
    const slug = c.req.param('slug');
    // Try by ID first
    let product = await c.env.DB.prepare('SELECT * FROM Product WHERE id = ?').bind(slug).first();
    // If not found, try by slugified name.
    // IMPORTANT: Only select id+name to avoid D1 OOM (SELECT * loads 67MB of base64 images)
    if (!product) {
      const { results } = await c.env.DB.prepare('SELECT id, name FROM Product WHERE active = 1').all();
      const match = results.find((p: any) => {
        const pSlug = p.name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim().slice(0, 80);
        return pSlug === slug;
      });
      if (match) {
        product = await c.env.DB.prepare('SELECT * FROM Product WHERE id = ?').bind(match.id).first();
      }
    }
    if (!product) return c.json({ error: 'Not found' }, 404);
    return c.json(deserializeProduct(product));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Per-product image — returns first image as binary with 1-year browser cache.
app.get('/api/products/:id/image', async (c) => {
  try {
    const id = c.req.param('id');
    const row = await c.env.DB.prepare('SELECT images FROM Product WHERE id = ?').bind(id).first();
    if (!row || !row.images) return c.json({ error: 'No image' }, 404);
    const images = parseJSON('images', row.images);
    if (!Array.isArray(images) || images.length === 0 || !images[0]) return c.json({ error: 'No image' }, 404);
    const first = images[0];
    if (typeof first === 'string' && first.startsWith('data:image/')) {
      const match = first.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/);
      if (match) {
        const binary = atob(match[2]);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return new Response(bytes, {
          headers: {
            'Content-Type': match[1],
            'Cache-Control': 'public, max-age=31536000, immutable',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }
    if (typeof first === 'string' && first.startsWith('http')) return Response.redirect(first, 302);
    return c.json({ error: 'Invalid image' }, 404);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get all categories
// Get all categories — excludes logoUrl (base64 images ~200KB each) for performance.
// Logo images served via /api/categories/:id/logo endpoint instead.
app.get('/api/categories', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT id, name, description, icon, color, parentCategoryId FROM Category ORDER BY name ASC'
    ).all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Per-category logo image — returns logoUrl as binary with 1-year browser cache.
app.get('/api/categories/:id/logo', async (c) => {
  try {
    const id = c.req.param('id');
    const row = await c.env.DB.prepare('SELECT logoUrl FROM Category WHERE id = ?').bind(id).first();
    if (!row || !row.logoUrl) return c.json({ error: 'No logo' }, 404);
    const logo = row.logoUrl;
    if (typeof logo === 'string' && logo.startsWith('data:image/')) {
      const match = logo.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/);
      if (match) {
        const binary = atob(match[2]);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return new Response(bytes, {
          headers: {
            'Content-Type': match[1],
            'Cache-Control': 'public, max-age=31536000, immutable',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }
    if (typeof logo === 'string' && logo.startsWith('http')) return Response.redirect(logo, 302);
    return c.json({ error: 'Invalid logo' }, 404);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get FAQs
app.get('/api/faqs', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM Faq WHERE active = 1 ORDER BY "order" ASC'
    ).all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get certificates
app.get('/api/certificates', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM Certificate WHERE active = 1 ORDER BY "order" ASC'
    ).all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get clients
app.get('/api/clients', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM Client WHERE active = 1 ORDER BY "order" ASC'
    ).all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get approved reviews
app.get('/api/reviews', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM Review WHERE approved = 1 ORDER BY rating DESC'
    ).all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get blogs
app.get('/api/blogs', async (c) => {
  try {
    const take = c.req.query('take');
    // Select ONLY absolute minimum columns — images/specs/features are stored as
    // huge JSON strings that can exceed D1's 50MB response limit when there are 300+ blogs.
    // The blog list page only needs id, title, excerpt, author, date for cards.
    // Full details are fetched on-demand (GET /api/blogs/:id).
    // Default limit to 50 blogs — fetching all 301 blogs takes too long and causes
    // the page to appear stuck on loading. The blog list page shows cards, not full content.
    let sql = 'SELECT id, title, subtitle, excerpt, machineName, machineModel, author, featured, active, viewCount, createdAt, updatedAt FROM Blog WHERE active = 1 ORDER BY id DESC LIMIT 50';
    if (take) sql = 'SELECT id, title, subtitle, excerpt, machineName, machineModel, author, featured, active, viewCount, createdAt, updatedAt FROM Blog WHERE active = 1 ORDER BY id DESC LIMIT ' + Number(take);
    const { results } = await c.env.DB.prepare(sql).all();
    return c.json(results.map((b: any) => ({
      ...b,
      images: [],
      specs: [],
      features: [],
      tags: [],
    })));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get single blog by ID
app.get('/api/blogs/:id', async (c) => {
  try {
    const blog = await c.env.DB.prepare('SELECT * FROM Blog WHERE id = ?').bind(c.req.param('id')).first();
    if (!blog) return c.json({ error: 'Not found' }, 404);
    return c.json({
      ...blog,
      images: parseJSON('images', blog.images),
      specs: parseJSON('specs', blog.specs),
      features: parseJSON('features', blog.features),
      tags: parseJSON('tags', blog.tags),
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get social links
app.get('/api/social-links', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM SocialLink WHERE active = 1 ORDER BY "order" ASC'
    ).all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get footer contacts
app.get('/api/footer-contacts', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM FooterContact WHERE active = 1 ORDER BY "order" ASC'
    ).all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get site content
app.get('/api/content', async (c) => {
  try {
    const content = await c.env.DB.prepare('SELECT * FROM SiteContent WHERE id = ?').bind('content-1').first();
    return c.json(content || {});
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Submit quote request
app.post('/api/quote', async (c) => {
  try {
    const body = await c.req.json();
    const id = 'quote-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await c.env.DB.prepare(
      'INSERT INTO QuoteRequest (id, name, company, email, mobile, gst, city, message, productId, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, body.name || '', body.company || '', body.email || '', body.mobile || '', body.gst || '', body.city || '', body.message || '', body.productId || '', 'pending').run();
    return c.json({ ok: true, id });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Submit cart request
app.post('/api/cart', async (c) => {
  try {
    const body = await c.req.json();
    const id = 'cart-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const items = JSON.stringify(body.items || []);
    await c.env.DB.prepare(
      'INSERT INTO CartRequest (id, customerName, companyName, mobile, email, gstNumber, items, totalItems, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, body.customerName || '', body.companyName || '', body.mobile || '', body.email || '', body.gstNumber || '', items, body.totalItems || 0, 'pending').run();
    return c.json({ ok: true, id });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// AI Chat
app.post('/api/ai/chat', async (c) => {
  try {
    const body = await c.req.json();
    const messages = body.messages || [];
    const lastMsg = messages[messages.length - 1]?.content?.toLowerCase() || '';

    // Greeting detection
    if (/^(hello|hi|hey|namaste|namaskar|vanakkam)/.test(lastMsg.trim())) {
      return c.json({
        reply: "Namaste! 🙏 Welcome to VTSE. I can help you find the right commercial kitchen equipment. What type of machine are you looking for?",
        chips: [
          { label: "Show cooking kettles" },
          { label: "Show fryers" },
          { label: "Show namkeen machines" },
          { label: "Get quote on WhatsApp" },
        ]
      });
    }

    // Product search
    const { results } = await c.env.DB.prepare('SELECT * FROM Product WHERE active = 1').all();
    const products = results.map(deserializeProduct);

    const searchTerms = lastMsg.split(/\s+/).filter((w: string) => w.length > 2);
    const scored = products.map((p: any) => {
      let score = 0;
      const haystack = `${p.name} ${p.model} ${p.shortDesc || ''} ${(p.seoHashtags || []).join(' ')}`.toLowerCase();
      for (const term of searchTerms) {
        if (haystack.includes(term)) score += 5;
      }
      if (p.featured) score += 1;
      return { p, score };
    }).filter((x: any) => x.score > 0).sort((a: any, b: any) => b.score - a.score).slice(0, 5);

    if (scored.length > 0) {
      const topProducts = scored.map((s: any) => s.p);
      const reply = `I found ${topProducts.length} machine${topProducts.length > 1 ? 's' : ''} matching your query:\n\n` +
        topProducts.map((p: any, i: number) => `${i + 1}. **${p.name}** (${p.model})\n   ${p.shortDesc}\n   Capacity: ${p.capacity} | Power: ${p.power}`).join('\n\n');
      return c.json({
        reply,
        chips: topProducts.slice(0, 3).map((p: any) => ({ label: `View ${p.name}` })),
      });
    }

    return c.json({
      reply: "I can help you find commercial kitchen equipment. Try asking about cooking kettles, fryers, namkeen machines, or any specific equipment you need.",
      chips: [
        { label: "Show all products" },
        { label: "Cooking kettles" },
        { label: "Fryers" },
        { label: "Namkeen machines" },
      ]
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// ADMIN AUTH
// ═══════════════════════════════════════════════════════════════
app.post('/api/admin/auth', async (c) => {
  try {
    const body = await c.req.json();
    const { email, password, accessCode } = body;

    const admin = await c.env.DB.prepare(
      'SELECT * FROM Admin WHERE email = ?'
    ).bind(email?.toLowerCase()).first();

    if (!admin) return c.json({ error: 'Invalid credentials' }, 401);

    // Simple password check (in production, use bcrypt)
    const { default: bcrypt } = await import('bcryptjs');
    const pwOk = bcrypt.compareSync(password, admin.passwordHash);
    const codeOk = accessCode === admin.accessCode;

    if (!pwOk || !codeOk) return c.json({ error: 'Invalid credentials' }, 401);

    // TOTP verification (4th factor) — only if admin has TOTP enabled
    if (admin.totpEnabled === 1 && admin.totpSecret) {
      const { totpCode } = body;
      if (!totpCode) {
        return c.json({
          error: 'Hardware token required. Please enter the 6-digit code from your Arduino.',
          totpRequired: true,
        }, 401);
      }
      // Check backup codes first
      const backupCodes = admin.totpBackupCodes ? JSON.parse(admin.totpBackupCodes) : [];
      const backupIdx = backupCodes.indexOf(String(totpCode).toUpperCase().trim());
      if (backupIdx >= 0) {
        backupCodes.splice(backupIdx, 1);
        await c.env.DB.prepare('UPDATE Admin SET totpBackupCodes = ? WHERE id = ?')
          .bind(JSON.stringify(backupCodes), admin.id).run();
      } else {
        const totpOk = await verifyTOTP(admin.totpSecret, String(totpCode));
        if (!totpOk) {
          return c.json({
            error: 'Invalid TOTP code. Please check your Arduino and try again.',
            totpRequired: true,
          }, 401);
        }
      }
    }

    // Generate JWT
    const { default: jwt } = await import('jsonwebtoken');
    const token = jwt.sign(
      { id: admin.id, email: admin.email, name: admin.name },
      c.env.ADMIN_JWT_SECRET || 'fallback-dev-secret',
      { expiresIn: '7d' }
    );

    return c.json({ ok: true, token, name: admin.name });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Admin middleware — verify JWT
async function adminAuth(c: any, next: any) {
  const auth = c.req.header('Authorization') || '';
  const token = auth.replace('Bearer ', '');
  if (!token) return c.json({ error: 'Unauthorized' }, 401);
  try {
    const { default: jwt } = await import('jsonwebtoken');
    const decoded = jwt.verify(token, c.env.ADMIN_JWT_SECRET || 'fallback-dev-secret');
    c.set('admin', decoded);
    await next();
  } catch {
    return c.json({ error: 'Unauthorized' }, 401);
  }
}

// ═══════════════════════════════════════════════════════════════
// ADMIN CRUD — PRODUCTS
// ═══════════════════════════════════════════════════════════════
app.get('/api/admin/products', adminAuth, async (c) => {
  try {
    // Select ONLY the absolute minimum columns — no images, no JSON fields, no fullDesc.
    // D1 has a 50MB response limit. SELECT * on 298+ products with base64 images exceeds it.
    const { results } = await c.env.DB.prepare(`
      SELECT id, name, model, shortDesc, mainCategoryId, subcategoryId, subSubCategoryId,
             capacity, power, warranty, stockStatus, badge, featured, active, viewCount, rating
      FROM Product ORDER BY name ASC
    `).all();
    return c.json(results.map((row: any) => ({
      ...row,
      images: [],
      techSpecs: [],
      keyFeatures: [],
      seoHashtags: [],
      additionalCategories: [],
      faqs: [],
      videos: [],
      featured: !!row.featured,
      active: !!row.active,
      relatedIds: [],
    })));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.post('/api/admin/products', adminAuth, async (c) => {
  try {
    const body = await c.req.json();
    // Strip non-DB fields: generateBlog (UI-only), relatedIds (stored in relatedFrom),
    // youtubeUrl2..10 (frontend-only fields; the `videos` JSON array is used instead)
    const {
      id, generateBlog, relatedIds,
      youtubeUrl2, youtubeUrl3, youtubeUrl4, youtubeUrl5,
      youtubeUrl6, youtubeUrl7, youtubeUrl8, youtubeUrl9, youtubeUrl10,
      ...data
    } = body;
    const newId = id || 'prod-' + Date.now().toString(36);
    
    // Serialize JSON fields (D1 only supports primitives)
    const jsonFields = ['images', 'techSpecs', 'keyFeatures', 'seoHashtags', 'additionalCategories', 'faqs', 'videos', 'arImages'];
    jsonFields.forEach(f => {
      if (Array.isArray(data[f])) data[f] = JSON.stringify(data[f]);
    });

    // Store relatedIds as comma-separated string in relatedFrom column
    if (Array.isArray(relatedIds)) {
      data.relatedFrom = relatedIds.filter(Boolean).join(',');
    }

    // Convert booleans
    if (typeof data.featured === 'boolean') data.featured = data.featured ? 1 : 0;
    if (typeof data.active === 'boolean') data.active = data.active ? 1 : 0;

    const keys = ['id', ...Object.keys(data)];
    const vals = [newId, ...Object.values(data)];
    const placeholders = keys.map(() => '?').join(', ');
    const colNames = keys.map(k => `"${k}"`).join(', ');

    await c.env.DB.prepare(
      `INSERT INTO Product (${colNames}) VALUES (${placeholders})`
    ).bind(...vals).run();

    const product = await c.env.DB.prepare('SELECT * FROM Product WHERE id = ?').bind(newId).first();

    // Auto-generate blog if admin checked "Generate Blog Post"
    if (generateBlog === true) {
      const blogId = await generateAndSaveBlog(c, deserializeProduct(product));
      const result = deserializeProduct(product);
      if (blogId) result._blogGenerated = blogId;
      return c.json(result);
    }

    return c.json(deserializeProduct(product));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.put('/api/admin/products', adminAuth, async (c) => {
  try {
    const body = await c.req.json();
    // Strip non-DB fields: generateBlog (UI-only), relatedIds (stored in relatedFrom),
    // youtubeUrl2..10 (frontend-only fields; the `videos` JSON array is used instead)
    const {
      id, generateBlog, relatedIds,
      youtubeUrl2, youtubeUrl3, youtubeUrl4, youtubeUrl5,
      youtubeUrl6, youtubeUrl7, youtubeUrl8, youtubeUrl9, youtubeUrl10,
      ...data
    } = body;
    if (!id) return c.json({ error: 'ID required' }, 400);

    // Serialize JSON fields (D1 only supports primitives)
    const jsonFields = ['images', 'techSpecs', 'keyFeatures', 'seoHashtags', 'additionalCategories', 'faqs', 'videos', 'arImages'];
    jsonFields.forEach(f => {
      if (Array.isArray(data[f])) data[f] = JSON.stringify(data[f]);
    });

    // Store relatedIds as comma-separated string in relatedFrom column.
    // Only touch relatedFrom when relatedIds is an array (allows clearing with []).
    if (Array.isArray(relatedIds)) {
      data.relatedFrom = relatedIds.filter(Boolean).join(',');
    }

    if (typeof data.featured === 'boolean') data.featured = data.featured ? 1 : 0;
    if (typeof data.active === 'boolean') data.active = data.active ? 1 : 0;

    const dataKeys = Object.keys(data);
    if (dataKeys.length === 0) {
      // Nothing to update (only relatedIds sent but it was undefined)
      const product = await c.env.DB.prepare('SELECT * FROM Product WHERE id = ?').bind(id).first();
      return c.json(deserializeProduct(product));
    }

    const setClauses = dataKeys.map(k => `"${k}" = ?`).join(', ');
    const vals = Object.values(data);

    await c.env.DB.prepare(
      `UPDATE Product SET ${setClauses} WHERE id = ?`
    ).bind(...vals, id).run();

    const product = await c.env.DB.prepare('SELECT * FROM Product WHERE id = ?').bind(id).first();

    // Auto-generate blog if admin checked "Generate Blog Post"
    if (generateBlog === true) {
      const blogId = await generateAndSaveBlog(c, deserializeProduct(product));
      const result = deserializeProduct(product);
      if (blogId) result._blogGenerated = blogId;
      return c.json(result);
    }

    return c.json(deserializeProduct(product));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.delete('/api/admin/products', adminAuth, async (c) => {
  try {
    const id = c.req.query('id');
    if (!id) return c.json({ error: 'ID required' }, 400);
    await c.env.DB.prepare('DELETE FROM Product WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// ADMIN — BILINGUAL KEYWORDS BATCH UPDATE
// ═══════════════════════════════════════════════════════════════
// POST /api/admin/products/bilingual-keywords
//   Body: { onlyIds?: string[], dryRun?: boolean }
//
// For every Product (or only those in `onlyIds`), scans the product name +
// capacity + power against KEYWORD_MAP and appends a single
//   "Also searched as: term1, term2, …"
// line to `shortDesc`. Idempotent: any pre-existing "Also searched as:" block
// is stripped first, then re-built from the latest map. The block contains
// English / Hindi (Devanagari) / Gujarati / romanized synonyms so that
// searching "badam" matches the Almond Cutting Machine.
//
// Returns: { ok, total, updated, skipped, failed, totalKeywords, samples }
// ───────────────────────────────────────────────────────────────────
const BILINGUAL_KEYWORD_MAP: Record<string, string[]> = {
  // ── Dry fruits & nuts ─────────────────────────────────────
  almond: ["badam", "बादाम", "બદામ", "almond slicer", "almond cutter", "almond chips"],
  cashew: ["kaju", "काजू", "કજુ", "kaju katli", "cashew cutter", "cashew slicer", "kaju barfi"],
  kaju: ["cashew", "काजू", "કજુ", "kaju katli", "kaju barfi", "cashew cutter"],
  "kaju katli": ["kaju barfi", "cashew sweet", "काजू कतली", "કજુ કટલી"],
  "kaju masti": ["kaju musti", "cashew sweet", "काजू मस्ती", "કજુ મસ્તી"],
  walnut: ["akhrot", "अखरोट", "અખરોટ"],
  pistachio: ["pista", "पिस्ता", "પિસ્તા"],
  dates: ["khajoor", "खजूर", "ખજૂર", "dry dates"],
  "dry dates": ["khajoor", "सूखी खजूर", "સૂકા ખજૂર"],
  apricot: ["khubani", "खुबानी", "ખુબાની"],
  peanut: ["moongphali", "मूंगफली", "મગફળી", "groundnut"],
  "dry fruit": ["sookha phal", "सूखा फल", "સૂકા મેવા", "dry fruits", "मेवा", "મેવો"],
  "nut roaster": ["dry fruit roaster", "नट रोस्टर", "નટ રોસ્ટર"],
  anjeer: ["fig", "अंजीर", "અંજીર"],
  coconut: ["nariyal", "नारियल", "નાળિયેરી", "khopra", "खोपरा"],

  // ── Food items / sweets / snacks ─────────────────────────
  namkeen: ["नमकीन", "નમકીન", "savory snack", "farsan", "फरसाण", "ફરસાણ", "namkin"],
  bhujia: ["भुजिया", "ભુજીયા", "bikaneri bhujia"],
  sev: ["सेव", "સેવ", "sev bhujia", "सेव भुजिया"],
  khoya: ["mava", "मावा", "खोया", "ખોયા", "માવા", "khoya maker"],
  mava: ["khoya", "मावा", "માવા", "खोया"],
  mawa: ["khoya", "मावा", "માવા", "खोया"],
  chakli: ["चकली", "ચકલી", "murukku"],
  "farsi puri": ["फरसी पुरी", "ફરસી પુરી"],
  dhokla: ["ढोकला", "ઢોકળા", "dhokla steamer"],
  khaman: ["खमन", "ખમણ", "khaman dhokla"],
  chapati: ["rotli", "roti", "रोटी", "રોટલી", "फुलका", "phulka", "chapati maker"],
  roti: ["rotli", "chapati", "રોટલી", "चपाती", "roti maker"],
  dosa: ["दोसा", "દોસા", "dosa batter", "dosa maker"],
  idli: ["इडली", "ઇડલી", "idli steamer", "idli batter"],
  besan: ["चना बेसन", "ચણા બેસન", "gram flour"],
  ghee: ["घी", "ઘી", "clarified butter"],
  jaggery: ["gud", "गुड़", "ગોળ"],
  gud: ["jaggery", "गुड़", "ગોળ"],
  halwa: ["हलवा", "હલવો", "halwa maker"],
  laddu: ["ladoo", "लड्डू", "લાડુ"],
  barfi: ["बर्फी", "બરફી", "burfi"],
  katli: ["कतली", "કટલી"],
  papad: ["पापड", "પાપડ", "papad maker"],
  samosa: ["समोसा", "સમોસા", "samosa maker"],
  fafda: ["फाफडा", "ફાફડા", "fafda maker"],
  chorafali: ["चोराफली", "ચોરાફળી"],
  mattho: ["मथ्ठो", "મથ્ઠો", "mattha"],
  shrikhand: ["श्रीखंड", "શ્રીખંડ"],
  chhas: ["छाछ", "છાશ", "buttermilk"],
  pani: ["पानी", "પાણી", "water"],
  pav: ["पाव", "પાવ", "pav maker"],
  mango: ["aam", "आम", "કેરી", "aam papad"],
  aam: ["mango", "आम", "કેરી"],
  guava: ["amrood", "अमरूद", "જામફળ"],
  papaya: ["papita", "पपीता", "પપૈયા"],
  milk: ["doodh", "दूध", "દૂધ"],
  dairy: ["डेयरी", "ડેરી", "milk product"],
  batter: ["बैटर", "બેટર", "idli dosa batter"],

  // ── Spices & masala ──────────────────────────────────────
  masala: ["मसाला", "મસાલો", "spice", "spices", "ground masala", "मसाले"],
  turmeric: ["haldi", "हल्दी", "હળદર"],
  coriander: ["dhania", "धनिया", "ધનિયા"],
  cumin: ["jeera", "जीरा", "જીરું"],
  pepper: ["kalimirch", "कालीमिर्च", "મરી"],
  chilli: ["mirch", "मिर्च", "મરચા"],
  "garam masala": ["गरम मसाला", "ગરમ મસાલો"],

  // ── Vegetables ──────────────────────────────────────────
  vegetable: ["sabzi", "सब्जी", "શાકભાજી", "veg", "भाजी"],
  onion: ["pyaaz", "प्याज", "ડુંગળી"],
  potato: ["aloo", "आलू", "બટાકા"],
  tomato: ["tamatar", "टमाटर", "ટમેટા"],
  carrot: ["gajar", "गाजर", "ગાજર"],
  cabbage: ["patta gobi", "पत्ता गोभी", "કોબી"],

  // ── Equipment types ─────────────────────────────────────
  fryer: ["karahi", "कड़ाही", "કડાઈ", "frying", "deep fry", "तलने वाली मशीन", "fryer machine"],
  "frying pan": ["kadai", "कड़ाही", "કડાઈ", "karahi"],
  mixer: ["मिक्सर", "મિક્સર", "grinder", "मिक्सिंग", "mixing machine"],
  grinder: ["पीसने वाली मशीन", "પીસવાની મશીન", "pulverizer", "crusher"],
  "wet grinder": ["गीली पीसने वाली मशीन", "ભીની પીસવાની મશીન"],
  blender: ["ब्लेंडर", "બ્લેન્ડર", "ribbon mixer", "powder mixer"],
  cooker: ["प्रेशर कुकर", "પ્રેશર કૂકર", "cooking kettle", "boiler"],
  steamer: ["स्टीमर", "સ્ટીમર", "idli steamer", "dhokla steamer"],
  tandoor: ["तंदूर", "તંદૂર", "clay oven", "tandoori"],
  oven: ["ओवन", "ઓવન", "baking", "baker"],
  "cooking range": ["कुकिंग रेंज", "કુકિંગ રેંજ", "gas stove", "burner"],
  "gas range": ["कुकिंग रेंज", "કુકિંગ રેંજ", "gas stove", "burner"],
  "display counter": ["डिस्प्ले काउंटर", "ડિસ્પ્લે કાઉન્ટર", "showcase"],
  refrigerator: ["फ्रिज", "ફ્રીજ", "cooler", "chiller", "freezer"],
  juicer: ["जूसर", "જ્યુસર", "juice extractor"],
  sugarcane: ["गन्ना", "શેરડી", "ganna", "sugarcane crusher"],
  "potato peeler": ["आलू छीलने वाली मशीन", "બટાકા છાલવાની મશીન"],
  peeler: ["छीलने वाली मशीन", "છાલવાની મશીન", "peeling machine"],
  "vegetable cutter": ["सब्जी काटने वाली मशीन", "શાકભાજી કાપવાની મશીન"],
  cutter: ["काटने वाली मशीन", "કાપવાની મશીન", "cutting machine"],
  slicer: ["स्लाइसर", "સ્લાઇસર", "slicing machine"],
  chopper: ["चोपर", "ચોપર", "chopping machine"],
  shredder: ["श्रेडर", "શ્રેડર", "shredding machine"],
  grater: ["ग्रेटर", "ગ્રેટર", "grating machine"],
  "dough mixer": ["आटा गूंथने वाली मशीन", "લોટ ગાળવાની મશીન", "atta kneader"],
  "dough kneader": ["आटा गूंथने वाली मशीन", "લોટ ગાળવાની મશીન", "dough kneading machine"],
  kneader: ["आटा गूंथने वाली मशीन", "લોટ ગાળવાની મશીન"],
  "namkeen machine": ["नमकीन मशीन", "નમકીન મશીન", "farsan machine", "sev machine"],
  pulverizer: ["पल्वराइजर", "પલ્વરાઇઝર", "masala grinder", "spice grinder"],
  "ribbon blender": ["रिबन ब्लेंडर", "રિબન બ્લેન્ડર", "powder blender", "powder mixer", "ribbon mixer"],
  "ribbon mixer": ["रिबन मिक्सर", "રિબન મિક્સર", "powder blender", "ribbon blender"],
  "cooking kettle": ["कुकिंग केटल", "કુકિંગ કેટલ", "jacketed kettle", "boiling pan", "kettle"],
  "jacketed kettle": ["कुकिंग केटल", "કુકિંગ કેટલ", "cooking kettle", "boiling pan"],
  planetary: ["प्लैनेटरी मिक्सर", "પ્લેનેટરી મિક્સર", "planetary mixer"],
  stirrer: ["स्टिरर", "સ્ટિરર", "चर्नर", "ચર્નર", "liquid stirrer"],
  churner: ["चर्नर", "ચર્નર", "बटर मिल्क चर्नर", "છાશ ચર્નર"],
  roaster: ["रोस्टर", "રોસ્ટર", "roasting machine"],
  "dining table": ["डाइनिंग टेबल", "ડાઇનિંગ ટેબલ", "dining table"],
  "cooking stove": ["कुकिंग स्टोव", "કુકિંગ સ્ટોવ", "gas stove"],
  "pressure cooker": ["प्रेशर कुकर", "પ્રેશર કૂકર", "industrial cooker"],
  "deck oven": ["डेक ओवन", "ડેક ઓવન", "bakery oven"],
  pressure: ["दबाव", "દબાણ"],
  steaming: ["भाप", "વરાળ"],
  washing: ["धुलाई", "ધોવાની"],
  washer: ["धोने वाली मशीन", "ધોવાની મશીન"],
  "waste bin": ["डस्टबिन", "ડસ્ટબિન", "dustbin"],
  dustbin: ["डस्टबिन", "ડસ્ટબિન", "waste bin"],
  "warm pot": ["वार्म पॉट", "વોર્મ પોટ", "food warmer", "hot pot"],
  warmer: ["वार्मर", "વોર્મર", "food warmer"],
  "food container": ["फूड कंटेनर", "ફૂડ કન્ટેનર", "insulated container"],
  trolley: ["ट्रॉली", "ટ્રોલી", "trolley cart"],
  rack: ["रैक", "રેક", "shelf rack"],
  shelf: ["शेल्फ", "શેલ્ફ", "undershelf"],
  sink: ["सिंक", "સિંક", "wash sink"],
  table: ["टेबल", "ટેબલ", "working table"],
  counter: ["काउंटर", "કાઉન્ટર"],
  vibro: ["वाइब्रो", "વાઇબ્રો", "vibro sifter"],
  "vibro shifter": ["वाइब्रो शिफ्टर", "વાઇબ્રો શિફ્ટર", "vibro sifter", "sifter machine"],
  "vibro sifter": ["वाइब्रो सिफ्टर", "વાઇબ્રો સિફ્ટર", "vibro shifter"],
  sifter: ["सिफ्टर", "સિફ્ટર", "siever"],
  shifter: ["शिफ्टर", "શિફ્ટર", "sifter"],
  crusher: ["क्रशर", "ક્રશર", "crushing machine"],
  pulper: ["पल्पर", "પલ્પર", "pulp machine"],
  mill: ["मिल", "મિલ", "grinding mill"],
  press: ["प्रेस", "પ્રેસ", "pressing machine"],
  "steam cooker": ["स्टीम कुकर", "સ્ટીમ કૂકર", "steam cooking machine"],
  generator: ["जेनरेटर", "જનરેટર"],
  "ozone generator": ["ओजोन जेनरेटर", "ઓઝોન જનરેટર"],

  // ── Materials & specs ───────────────────────────────────
  "stainless steel": ["स्टेनलेस स्टील", "ss 304", "food grade steel", "stainless"],
  "ss 304": ["stainless steel 304", "food grade", "hygienic", "स्टेनलेस स्टील 304"],
  ss304: ["stainless steel 304", "food grade", "hygienic"],
  "heavy duty": ["हेवी ड्यूटी", "હેવી ડ્યુટી", "industrial grade", "मजबूत"],
  "food grade": ["फूड ग्रेड", "ફૂડ ગ્રેડ", "hygienic steel"],
  tilting: ["टिल्टिंग", "ટિલ્ટિંગ", "tiltable"],
  insulated: ["इंसुलेटेड", "ઇન્સ્યુલેટેડ"],
  "double jacket": ["डबल जैकेट", "ડબલ જેકેટ", "jacketed"],
  jacketed: ["जैकेटेड", "જેકેટેડ", "double jacket"],
  "thermic oil": ["थर्मिक ऑयल", "થર્મિક ઓઇલ"],
  lpg: ["एलपीजी", "એલપીજી"],
  png: ["पीएनजी", "પીએનજી"],
  electric: ["इलेक्ट्रिक", "ઇલેક્ટ્રિક"],
  automatic: ["ऑटोमैटिक", "ઓટોમેટિક"],
  manual: ["मैनुअल", "મેન્યુઅલ"],
  "copper motor": ["कॉपर मोटर", "કોપર મોટર"],

  // ── Business terms ───────────────────────────────────────
  commercial: ["व्यावसायिक", "વ્યાવસાયિક", "industrial", "heavy duty"],
  industrial: ["औद्योगिक", "ઔદ્યોગિક", "factory", "large scale"],
  hotel: ["होटल", "હોટેલ", "restaurant", "catering"],
  restaurant: ["रेस्टोरेंट", "રેસ્ટોરન્ટ", "hotel", "dining"],
  catering: ["केटरिंग", "કેટરિંગ", "event catering", "bulk cooking"],
  bakery: ["बेकरी", "બેકરી", "baking"],
  "sweet shop": ["मिठाई दुकान", "મિઠાઈ ની દુકાન", "halwai"],
  factory: ["कारखाना", "કારખાનું", "manufacturing", "production"],
  canteen: ["कैंटीन", "કેન્ટીન"],
  "bulk cooking": ["बल्क कुकिंग", "બલ્ક કુકિંગ"],
};

// Sorted longest-first so multi-word phrases match before their single-word
// components ("dry fruit" before "fruit", "potato peeler" before "potato"…)
const BILINGUAL_SORTED_KEYS = Object.keys(BILINGUAL_KEYWORD_MAP).sort((a, b) => b.length - a.length);

function normalizeBilingualText(s: string): string {
  return (s || "")
    .toLowerCase()
    .replace(/[–—-]/g, " ")
    .replace(/[^a-z0-9\u0900-\u097f\u0a80-\u0aff\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesBilingualKey(text: string, key: string): boolean {
  const k = key.toLowerCase();
  if (k.includes(" ")) return text.includes(k);
  const re = new RegExp(`(?:^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[^a-z0-9]|$)`);
  return re.test(text);
}

function computeBilingualKeywords(p: any): string[] {
  const haystack = normalizeBilingualText([p.name || "", p.model || "", p.capacity || "", p.power || ""].join(" "));
  const collected: string[] = [];
  const seen = new Set<string>();
  const alreadyInHaystack = new Set(haystack.split(" ").filter(Boolean));
  for (const key of BILINGUAL_SORTED_KEYS) {
    if (matchesBilingualKey(haystack, key)) {
      for (const syn of BILINGUAL_KEYWORD_MAP[key]) {
        const synL = syn.toLowerCase().trim();
        if (!synL || alreadyInHaystack.has(synL) || seen.has(synL)) continue;
        seen.add(synL);
        collected.push(syn);
      }
    }
  }
  return collected;
}

function stripExistingSearchBlock(shortDesc: string): string {
  if (!shortDesc) return "";
  return shortDesc
    .replace(/\s*\n*\s*Also searched as:[\s\S]*$/i, "")
    .replace(/\s+$/, "")
    .trim();
}

app.post('/api/admin/products/bilingual-keywords', adminAuth, async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const onlyIds: string[] | null = Array.isArray(body?.onlyIds) && body.onlyIds.length > 0 ? body.onlyIds : null;
    const dryRun: boolean = body?.dryRun === true;

    const { results } = await c.env.DB.prepare(
      'SELECT id, name, model, shortDesc, capacity, power FROM Product' + (onlyIds ? ` WHERE id IN (${onlyIds.map(() => '?').join(',')})` : '')
    ).bind(...(onlyIds || [])).all();

    let updated = 0, skipped = 0, failed = 0, totalKeywords = 0;
    const samples: any[] = [];

    for (const row of results) {
      const kws = computeBilingualKeywords(row);
      const base = stripExistingSearchBlock(row.shortDesc || "");
      const newShort = kws.length ? `${base}\n\nAlso searched as: ${kws.join(", ")}` : base;

      if (newShort === (row.shortDesc || "").trim()) { skipped++; continue; }
      totalKeywords += kws.length;
      if (dryRun) {
        updated++;
        if (samples.length < 5) samples.push({ id: row.id, name: row.name, keywordsAdded: kws.length, sample: kws.slice(0, 8) });
        continue;
      }
      try {
        await c.env.DB.prepare('UPDATE Product SET shortDesc = ? WHERE id = ?').bind(newShort, row.id).run();
        updated++;
        if (samples.length < 5) samples.push({ id: row.id, name: row.name, keywordsAdded: kws.length, sample: kws.slice(0, 8) });
      } catch (e) {
        failed++;
      }
    }

    return c.json({
      ok: true,
      total: results.length,
      updated,
      skipped,
      failed,
      totalKeywords,
      dryRun,
      samples,
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// ADMIN CRUD — CATEGORIES
// ═══════════════════════════════════════════════════════════════
app.get('/api/admin/categories', adminAuth, async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM Category ORDER BY name ASC').all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.post('/api/admin/categories', adminAuth, async (c) => {
  try {
    const body = await c.req.json();
    const { id, ...data } = body;
    const newId = id || 'cat-' + Date.now().toString(36);
    const keys = ['id', ...Object.keys(data)];
    const vals = [newId, ...Object.values(data)];
    const placeholders = keys.map(() => '?').join(', ');
    const colNames = keys.map(k => `"${k}"`).join(', ');
    await c.env.DB.prepare(`INSERT INTO Category (${colNames}) VALUES (${placeholders})`).bind(...vals).run();
    const cat = await c.env.DB.prepare('SELECT * FROM Category WHERE id = ?').bind(newId).first();
    return c.json(cat);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.put('/api/admin/categories', adminAuth, async (c) => {
  try {
    const body = await c.req.json();
    const { id, generateBlog, ...data } = body;
    if (!id) return c.json({ error: 'ID required' }, 400);
    const setClauses = Object.keys(data).map(k => `"${k}" = ?`).join(', ');
    const vals = Object.values(data);
    await c.env.DB.prepare(`UPDATE Category SET ${setClauses} WHERE id = ?`).bind(...vals, id).run();
    const cat = await c.env.DB.prepare('SELECT * FROM Category WHERE id = ?').bind(id).first();
    return c.json(cat);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.delete('/api/admin/categories', adminAuth, async (c) => {
  try {
    const id = c.req.query('id');
    if (!id) return c.json({ error: 'ID required' }, 400);
    await c.env.DB.prepare('DELETE FROM Category WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// ADMIN — CONTENT, BLOG, CLIENTS, etc. (Generic CRUD)
// ═══════════════════════════════════════════════════════════════

// Map plural/singular/alias URL params to actual D1 table names.
// e.g. "clients" -> "Client", "footerContacts" -> "FooterContact".
const TABLE_ALIASES: Record<string, string> = {
  blog: 'Blog',
  blogs: 'Blog',
  client: 'Client',
  clients: 'Client',
  certificate: 'Certificate',
  certificates: 'Certificate',
  socialLink: 'SocialLink',
  socialLinks: 'SocialLink',
  footerContact: 'FooterContact',
  footerContacts: 'FooterContact',
  faq: 'Faq',
  faqs: 'Faq',
  review: 'Review',
  reviews: 'Review',
  quote: 'QuoteRequest',
  quotes: 'QuoteRequest',
  quoteRequest: 'QuoteRequest',
  quoteRequests: 'QuoteRequest',
  cartRequest: 'CartRequest',
  cartRequests: 'CartRequest',
  socialPost: 'SocialPost',
  socialPosts: 'SocialPost',
  seoSetting: 'SeoSetting',
  seoSettings: 'SeoSetting',
  customSection: 'CustomSection',
  customSections: 'CustomSection',
  content: 'SiteContent',
  aiTraining: 'AITraining',
  aiTrainings: 'AITraining',
};

// Fields that are JSON-encoded in the DB and must be serialized on write
const JSON_FIELDS_BY_TABLE: Record<string, string[]> = {
  Product: ['images', 'techSpecs', 'keyFeatures', 'seoHashtags', 'additionalCategories', 'faqs', 'videos', 'arImages'],
  Blog: ['images', 'specs', 'features', 'tags'],
  CartRequest: ['items'],
  SiteContent: ['sectionAlignments'],
};

// Boolean (INTEGER 0/1) fields per table
const BOOL_FIELDS_BY_TABLE: Record<string, string[]> = {
  Product: ['featured', 'active'],
  Blog: ['featured', 'active'],
  Client: ['active'],
  SocialLink: ['active'],
  SocialPost: [],
  Certificate: ['active'],
  FooterContact: ['active'],
  Faq: ['active'],
  Review: ['approved'],
  CustomSection: ['active'],
  AITraining: ['active'],
};

function resolveTable(raw: string): string | null {
  return TABLE_ALIASES[raw] || null;
}

function serializeRowForDB(tableName: string, data: any): any {
  const out: any = {};
  const jsonFields = JSON_FIELDS_BY_TABLE[tableName] || [];
  const boolFields = BOOL_FIELDS_BY_TABLE[tableName] || [];
  for (const [k, v] of Object.entries(data || {})) {
    if (jsonFields.includes(k) && Array.isArray(v)) {
      out[k] = JSON.stringify(v);
    } else if (jsonFields.includes(k) && v !== null && typeof v === 'object') {
      out[k] = JSON.stringify(v);
    } else if (boolFields.includes(k) && typeof v === 'boolean') {
      out[k] = v ? 1 : 0;
    } else {
      out[k] = v;
    }
  }
  return out;
}

function deserializeRow(tableName: string, row: any): any {
  const r: any = { ...row };
  const jsonFields = JSON_FIELDS_BY_TABLE[tableName] || [];
  const boolFields = BOOL_FIELDS_BY_TABLE[tableName] || [];
  for (const f of jsonFields) {
    if (typeof r[f] === 'string') {
      try { r[f] = JSON.parse(r[f]); } catch { r[f] = []; }
    }
  }
  for (const f of boolFields) {
    r[f] = r[f] === 1 || r[f] === true || r[f] === '1' || r[f] === 'true';
  }
  return r;
}

// Migration endpoint — adds homepageOrder column to Product table
app.get('/api/admin/migrate-homepage-order', adminAuth, async (c) => {
  try {
    // Check if column already exists
    const info = await c.env.DB.prepare('PRAGMA table_info(Product)').all();
    const hasCol = info.results?.some((r: any) => r.name === 'homepageOrder');
    if (!hasCol) {
      await c.env.DB.prepare('ALTER TABLE Product ADD COLUMN homepageOrder INTEGER DEFAULT 0').run();
    }
    // Also check for slug column
    const hasSlug = info.results?.some((r: any) => r.name === 'slug');
    if (!hasSlug) {
      await c.env.DB.prepare('ALTER TABLE Product ADD COLUMN slug TEXT').run();
    }
    return c.json({
      ok: true,
      message: `Migration complete. homepageOrder: ${hasCol ? 'exists' : 'added'}, slug: ${hasSlug ? 'exists' : 'added'}`
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Generate slug from product name
function generateSlug(name: string): string {
  return name.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
    .slice(0, 80);
}

// Get product by slug (for short URL /m/{slug})
app.get('/api/products/slug/:slug', async (c) => {
  try {
    const slug = c.req.param('slug');
    // Try by slug column first
    let product = await c.env.DB.prepare('SELECT id, name, slug FROM Product WHERE slug = ?').bind(slug).first();
    if (product) {
      return c.json(product);
    }
    // Fallback: try by auto-generated slug from name
    const { results } = await c.env.DB.prepare('SELECT id, name FROM Product WHERE active = 1').all();
    const match = results.find((p: any) => generateSlug(p.name) === slug);
    if (match) {
      return c.json(match);
    }
    return c.json({ error: 'Not found' }, 404);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Set custom slug for a product
app.put('/api/admin/products/slug', adminAuth, async (c) => {
  try {
    const body = await c.req.json();
    const { id, slug } = body;
    if (!id) return c.json({ error: 'ID required' }, 400);
    const cleanSlug = (slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').trim().slice(0, 80);
    await c.env.DB.prepare('UPDATE Product SET slug = ? WHERE id = ?').bind(cleanSlug, id).run();
    return c.json({ ok: true, slug: cleanSlug });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Batch update homepage order — accepts {orders: {productId: orderNumber, ...}}
app.post('/api/admin/homepage-order', adminAuth, async (c) => {
  try {
    const body = await c.req.json();
    const orders = body.orders || {};
    // Reset all to 0 first
    await c.env.DB.prepare('UPDATE Product SET homepageOrder = 0').run();
    // Set each product's order
    for (const [productId, order] of Object.entries(orders)) {
      await c.env.DB.prepare('UPDATE Product SET homepageOrder = ? WHERE id = ?')
        .bind(order as number, productId).run();
    }
    return c.json({ ok: true, updated: Object.keys(orders).length });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Get homepage order mapping
app.get('/api/admin/homepage-order', adminAuth, async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT id, name, model, homepageOrder FROM Product WHERE homepageOrder > 0 ORDER BY homepageOrder ASC'
    ).all();
    return c.json(results || []);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.get('/api/admin/stats', adminAuth, async (c) => {
  try {
    const [products, categories, blogs, reviews, clients, quotes] = await Promise.all([
      c.env.DB.prepare('SELECT COUNT(*) as c FROM Product').first(),
      c.env.DB.prepare('SELECT COUNT(*) as c FROM Category').first(),
      c.env.DB.prepare('SELECT COUNT(*) as c FROM Blog').first(),
      c.env.DB.prepare('SELECT COUNT(*) as c FROM Review WHERE approved = 1').first(),
      c.env.DB.prepare('SELECT COUNT(*) as c FROM Client').first(),
      c.env.DB.prepare('SELECT COUNT(*) as c FROM QuoteRequest').first(),
    ]);
    return c.json({
      products: products?.c || 0,
      categories: categories?.c || 0,
      blogs: blogs?.c || 0,
      reviews: reviews?.c || 0,
      clients: clients?.c || 0,
      quotes: quotes?.c || 0,
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.post('/api/admin/totp-setup', adminAuth, async (c) => {
  try {
    const body = await c.req.json();
    const { action, code } = body;
    const admin = c.get('admin');

    const adminRow = await c.env.DB.prepare('SELECT * FROM Admin WHERE id = ?').bind(admin.id).first();

    if (action === 'generate') {
      const secret = generateSecret();
      const backupCodes = generateBackupCodes();
      await c.env.DB.prepare('UPDATE Admin SET totpSecret = ?, totpBackupCodes = ? WHERE id = ?')
        .bind(secret, JSON.stringify(backupCodes), admin.id).run();
      return c.json({ secret, backupCodes, message: 'Secret generated. Program your Arduino with this secret, then verify with a code.' });
    }

    if (action === 'showcode') {
      // Show current expected TOTP code so user can compare with Arduino
      if (!adminRow.totpSecret) return c.json({ error: 'Generate a secret first' }, 400);
      const currentCode = await generateTOTP(adminRow.totpSecret, Date.now());
      const serverUTC = new Date().toISOString();
      const secondsLeft = 30 - Math.floor((Date.now() / 1000) % 30);
      return c.json({
        currentCode,
        serverUTC,
        secondsLeft,
        secret: adminRow.totpSecret,
        message: `Server expects code: ${currentCode}. Compare with your Arduino LCD.`
      });
    }

    if (action === 'verify') {
      if (!adminRow.totpSecret) return c.json({ error: 'Generate a secret first' }, 400);
      if (!code) return c.json({ error: 'Code required' }, 400);
      const valid = await verifyTOTP(adminRow.totpSecret, String(code));
      if (!valid) return c.json({ error: 'Invalid code' }, 401);
      await c.env.DB.prepare('UPDATE Admin SET totpEnabled = 1 WHERE id = ?').bind(admin.id).run();
      return c.json({ ok: true, message: 'TOTP enabled!' });
    }

    if (action === 'disable') {
      if (!adminRow.totpEnabled) return c.json({ error: 'TOTP not enabled' }, 400);
      // Allow disable with either a valid TOTP code OR a backup code
      const valid = await verifyTOTP(adminRow.totpSecret, String(code));
      if (!valid) {
        // Check backup codes
        const backupCodes = adminRow.totpBackupCodes ? JSON.parse(adminRow.totpBackupCodes) : [];
        const backupIdx = backupCodes.indexOf(String(code).toUpperCase().trim());
        if (backupIdx < 0) return c.json({ error: 'Invalid code' }, 401);
      }
      await c.env.DB.prepare('UPDATE Admin SET totpEnabled = 0, totpSecret = NULL, totpBackupCodes = NULL WHERE id = ?').bind(admin.id).run();
      return c.json({ ok: true, message: 'TOTP disabled' });
    }

    if (action === 'status') {
      return c.json({
        enabled: adminRow.totpEnabled === 1,
        hasSecret: !!adminRow.totpSecret,
        backupCodes: adminRow.totpBackupCodes ? JSON.parse(adminRow.totpBackupCodes).length : 0,
      });
    }

    return c.json({ error: 'Invalid action' }, 400);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});



// Emergency disable TOTP — GET endpoint, no code required
app.get('/api/admin/totp-emergency-disable', adminAuth, async (c) => {
  try {
    const admin = c.get('admin');
    await c.env.DB.prepare('UPDATE Admin SET totpEnabled = 0, totpSecret = NULL, totpBackupCodes = NULL WHERE id = ?').bind(admin.id).run();
    return c.json({ ok: true, message: 'TOTP emergency disabled' });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// TEMP: Reset admin credentials (REMOVE AFTER USE)
app.get('/api/reset-admin', async (c) => {
  try {
    const { default: bcrypt } = await import('bcryptjs');
    const newHash = bcrypt.hashSync('Navin93726_0897_jp_vtse', 10);
    await c.env.DB.prepare('UPDATE Admin SET email = ?, passwordHash = ?, accessCode = ?, totpEnabled = 0, totpSecret = NULL, totpBackupCodes = NULL')
      .bind('navin_vtse_93726@gmail.com', newHash, 'NAVIN-PATHAK-0897-93726-VTSE').run();
    const row = await c.env.DB.prepare('SELECT id, email, name, accessCode, totpEnabled FROM Admin').first();
    return c.json({ ok: true, message: 'Admin credentials updated', email: row?.email, accessCode: row?.accessCode, totpEnabled: row?.totpEnabled });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// BULK HASHTAG ADDER — adds generic + machine-specific hashtags
// to all blog content (at the end)
// ═══════════════════════════════════════════════════════════════
app.post('/api/admin/blog/bulk-hashtags', adminAuth, async (c) => {
  try {
    const admin = c.get('admin');
    const { results: blogs } = await c.env.DB.prepare('SELECT id, title, content, machineName FROM Blog').all();

    // Generic hashtags that apply to ALL blogs (132 tags)
    const genericHashtags = [
      '#FoodProcessingMachine', '#FoodProcessingEquipment', '#FoodIndustryEquipment',
      '#IndustrialEquipment', '#ProcessEquipment', '#ManufacturingEquipment',
      '#FactoryEquipment', '#ProductionMachine', '#ProductionEquipment',
      '#MadeInIndia', '#MadeInIndiaMachinery', '#IndianManufacturing',
      '#IndianMachinery', '#IndiaManufacturer', '#IndianManufacturer',
      '#MachineManufacturerIndia', '#IndustrialEquipmentManufacturer',
      '#GujaratManufacturer', '#RajkotManufacturer', '#VTSE',
      '#VishvakarmaTechnoSteel', '#VishvakarmaTechnoSteelEquipments',
      '#QualityFoodMachinery', '#IndustrialFoodMachinery',
      '#ExportQualityMachine', '#ExportMachinery', '#IndustrialMachinery',
      '#GlobalMachinery', '#GlobalManufacturing',
      '#FoodProcessingMachinery', '#CommercialFoodProcessing',
      '#IndustrialSolutions', '#ProcessEngineering',
      '#FoodProcessingSolutions', '#CustomEngineering',
      '#IndustrialAutomation', '#FactorySolutions', '#ProductionSolutions',
      '#ExportFromIndia', '#IndianExporters', '#ManufacturingInIndia',
      '#B2BManufacturing', '#IndustrialB2B', '#B2BMachine',
      '#FoodProcessingMachineExporter', '#IndustrialEquipmentExporter',
      '#MachineryExporterIndia', '#IndianMachineryExporter', '#IndiaToGlobal',
      '#GlobalFoodProcessing', '#InternationalMachinery', '#InternationalManufacturing',
      '#GlobalIndustrialEquipment', '#IndustrialMachinerySupplier',
      '#FoodProcessingEquipmentSupplier', '#B2BIndustrialEquipment',
      '#B2BMachineSupplier', '#IndustrialEquipmentSupplier',
      '#FoodIndustry', '#CommercialKitchenEquipment', '#CommercialKitchen',
      '#RestaurantEquipment', '#HotelEquipment', '#CateringEquipment',
      '#IndustrialKitchen', '#FoodServiceEquipment', '#KitchenMachinery',
      '#SS304Equipment', '#StainlessSteelEquipment', '#FoodGradeEquipment',
      '#HygienicEquipment', '#DurableEquipment', '#HeavyDutyEquipment',
      '#CommercialFoodMachine', '#FoodMachineryIndia',
      '#KitchenEquipmentManufacturer', '#FoodEquipmentManufacturer',
      '#IndustrialFoodProcessing', '#FoodProcessingIndustry',
      '#CommercialKitchenIndia', '#RestaurantKitchenEquipment',
      '#HotelKitchenEquipment', '#CateringKitchenEquipment',
      '#FoodProduction', '#FoodManufacturing', '#IndustrialFoodProduction',
      '#CommercialCookingEquipment', '#BatchProcessing',
      '#ContinuousProcessing', '#FoodProcessingPlant',
      '#IndustrialFoodPlant', '#CommercialFoodPlant',
      '#FoodProcessingUnit', '#FoodManufacturingUnit',
      '#CommercialKitchenMachinery', '#IndustrialKitchenEquipment',
      '#ProfessionalKitchenEquipment', '#FoodServiceMachinery',
      '#KitchenProcessingEquipment', '#FoodPreparationEquipment',
      '#CommercialFoodPreparation', '#IndustrialFoodEquipment',
      '#FoodIndustrySolutions', '#CommercialFoodSolutions',
      '#IndustrialFoodSolutions', '#KitchenEquipmentIndia',
      '#FoodMachineryManufacturer', '#KitchenMachineryManufacturer',
      '#IndustrialEquipmentIndia', '#FoodTech', '#FoodTechnology',
      '#IndustrialFoodTech', '#FoodProcessingTechnology',
      '#CommercialFoodTech', '#KitchenTechnology', '#FoodSafety',
      '#FoodHygiene', '#IndustrialFoodSafety', '#CommercialFoodSafety',
      '#QualityAssurance', '#ISO9001', '#ISO9001Certified',
      '#QualityEquipment', '#ReliableEquipment', '#PrecisionEquipment',
      '#EnergyEfficient', '#EnergySaving', '#CostEffective',
      '#LowMaintenance', '#EasyToClean', '#FoodGradeConstruction',
      '#SanitaryDesign', '#CommercialGrade', '#IndustrialGrade'
    ];

    let updated = 0;
    let skipped = 0;

    for (const blog of blogs) {
      if (!blog.content) continue;

      // Check if blog already has hashtags (has # at the end)
      const alreadyHasTags = blog.content.trim().endsWith('#') ||
        blog.content.includes('#MadeInIndia') ||
        blog.content.includes('#VTSE') ||
        (blog.content.match(/#[A-Za-z0-9]{5,}/g) || []).length > 20;

      if (alreadyHasTags) {
        skipped++;
        continue;
      }

      // Generate machine-specific hashtags from blog title/machine name
      const machineName = (blog.machineName || blog.title || '').toLowerCase();
      const machineWords = machineName.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2 && !['the', 'and', 'for', 'with', 'machine'].includes(w));

      let machineTags = [];
      // Add machine name as hashtag
      const cleanName = (blog.machineName || blog.title || '').replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '');
      if (cleanName.length > 3) machineTags.push('#' + cleanName);

      // Add individual word combinations
      machineWords.forEach(w => {
        if (w.length > 3) machineTags.push('#' + w + 'Machine');
      });

      // Combine all hashtags
      const allTags = [...new Set([...machineTags, ...genericHashtags])];
      const hashtagBlock = '\n\n' + allTags.join(' ');

      // Append hashtags to content
      const newContent = blog.content + hashtagBlock;

      await c.env.DB.prepare('UPDATE Blog SET content = ? WHERE id = ?')
        .bind(newContent, blog.id).run();
      updated++;
    }

    return c.json({
      ok: true,
      message: `Hashtags added to ${updated} blogs. ${skipped} blogs already had hashtags.`,
      updated,
      skipped,
      total: blogs.length,
      genericHashtagCount: genericHashtags.length,
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.get('/api/admin/totp-status', adminAuth, async (c) => {
  try {
    const admin = c.get('admin');
    const adminRow = await c.env.DB.prepare('SELECT totpEnabled, totpSecret, totpBackupCodes FROM Admin WHERE id = ?').bind(admin.id).first();
    return c.json({
      enabled: adminRow?.totpEnabled === 1,
      hasSecret: !!adminRow?.totpSecret,
      backupCodes: adminRow?.totpBackupCodes ? JSON.parse(adminRow.totpBackupCodes).length : 0,
    });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// NEWSLETTER SUBSCRIBERS — registered before /:table catch-all so
// Hono routes these explicit paths first.
// ═══════════════════════════════════════════════════════════════

// Admin: list all subscribers
app.get('/api/admin/subscribers', adminAuth, async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM Subscriber ORDER BY subscribedAt DESC').all();
    return c.json(results);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// Admin: delete a subscriber
app.delete('/api/admin/subscribers', adminAuth, async (c) => {
  try {
    const id = c.req.query('id');
    if (!id) return c.json({ error: 'ID required' }, 400);
    await c.env.DB.prepare('DELETE FROM Subscriber WHERE id = ?').bind(id).run();
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.get('/api/admin/:table', adminAuth, async (c) => {
  try {
    const raw = c.req.param('table');
    const tableName = resolveTable(raw);
    if (!tableName) return c.json({ error: 'Invalid table' }, 400);
    // For Blog, select only lightweight columns — `content` is a huge text field
    // that exceeds D1's 50MB response limit when there are many blogs.
    let sql: string;
    if (tableName === 'Blog') {
      sql = 'SELECT id, title, subtitle, excerpt, machineName, machineModel, author, tags, featured, active, viewCount, createdAt, updatedAt FROM "Blog" ORDER BY id DESC';
    } else {
      sql = `SELECT * FROM "${tableName}"`;
    }
    const { results } = await c.env.DB.prepare(sql).all();
    return c.json((results || []).map((row: any) => deserializeRow(tableName, row)));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.post('/api/admin/:table', adminAuth, async (c) => {
  try {
    const raw = c.req.param('table');
    const tableName = resolveTable(raw);
    if (!tableName) return c.json({ error: 'Invalid table' }, 400);

    const body = await c.req.json();
    const { id, ...rest } = body;

    // SiteContent has a single fixed row (id="content-1"). POST => UPSERT.
    if (tableName === 'SiteContent') {
      const fixedId = 'content-1';
      const serialized = serializeRowForDB(tableName, { ...rest, id: fixedId });
      const existing = await c.env.DB.prepare('SELECT id FROM "SiteContent" WHERE id = ?').bind(fixedId).first();
      if (existing) {
        const keys = Object.keys(serialized).filter(k => k !== 'id');
        const setClauses = keys.map(k => `"${k}" = ?`).join(', ');
        const vals = keys.map(k => serialized[k]);
        if (keys.length > 0) {
          await c.env.DB.prepare(`UPDATE "SiteContent" SET ${setClauses} WHERE id = ?`).bind(...vals, fixedId).run();
        }
      } else {
        const keys = Object.keys(serialized);
        const placeholders = keys.map(() => '?').join(', ');
        const colNames = keys.map(k => `"${k}"`).join(', ');
        const vals = keys.map(k => serialized[k]);
        await c.env.DB.prepare(`INSERT INTO "SiteContent" (${colNames}) VALUES (${placeholders})`).bind(...vals).run();
      }
      const row = await c.env.DB.prepare('SELECT * FROM "SiteContent" WHERE id = ?').bind(fixedId).first();
      return c.json(deserializeRow(tableName, row));
    }

    const newId = id || `${raw}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const serialized = serializeRowForDB(tableName, { ...rest, id: newId });
    const keys = Object.keys(serialized);
    const placeholders = keys.map(() => '?').join(', ');
    const colNames = keys.map(k => `"${k}"`).join(', ');
    const vals = keys.map(k => serialized[k]);
    await c.env.DB.prepare(`INSERT INTO "${tableName}" (${colNames}) VALUES (${placeholders})`).bind(...vals).run();
    const row = await c.env.DB.prepare(`SELECT * FROM "${tableName}" WHERE id = ?`).bind(newId).first();
    return c.json(deserializeRow(tableName, row));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.put('/api/admin/:table', adminAuth, async (c) => {
  try {
    const raw = c.req.param('table');
    const tableName = resolveTable(raw);
    if (!tableName) return c.json({ error: 'Invalid table' }, 400);

    const body = await c.req.json();
    const { id, ...rest } = body;
    if (!id) return c.json({ error: 'ID required' }, 400);

    const serialized = serializeRowForDB(tableName, rest);
    const keys = Object.keys(serialized);
    if (keys.length === 0) return c.json({ error: 'No fields to update' }, 400);
    const setClauses = keys.map(k => `"${k}" = ?`).join(', ');
    const vals = keys.map(k => serialized[k]);
    await c.env.DB.prepare(`UPDATE "${tableName}" SET ${setClauses} WHERE id = ?`).bind(...vals, id).run();
    const row = await c.env.DB.prepare(`SELECT * FROM "${tableName}" WHERE id = ?`).bind(id).first();
    return c.json(deserializeRow(tableName, row));
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

app.delete('/api/admin/:table', adminAuth, async (c) => {
  try {
    const raw = c.req.param('table');
    const tableName = resolveTable(raw);
    if (!tableName) return c.json({ error: 'Invalid table' }, 400);

    // For SiteContent, "delete" is a no-op (single fixed row).
    if (tableName === 'SiteContent') {
      return c.json({ ok: true, note: 'SiteContent row is reserved — use PUT to update' });
    }

    const id = c.req.query('id');
    if (!id) return c.json({ error: 'ID required' }, 400);
    await c.env.DB.prepare(`DELETE FROM "${tableName}" WHERE id = ?`).bind(id).run();
    return c.json({ ok: true });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// STATS
// ═══════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════
// EXPORT
// ═══════════════════════════════════════════════════════════════
export default app;

// ═══════════════════════════════════════════════════════════════
// TOTP — Hardware Token (Arduino)
// ═══════════════════════════════════════════════════════════════

// Base32 decode
function base32Decode(input: string): Uint8Array {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  const bytes: number[] = [];
  let buffer = 0, bitsLeft = 0;
  for (const c of cleaned) {
    const val = chars.indexOf(c);
    if (val === -1) continue;
    buffer = (buffer << 5) | val;
    bitsLeft += 5;
    if (bitsLeft >= 8) {
      bytes.push((buffer >> (bitsLeft - 8)) & 0xff);
      bitsLeft -= 8;
    }
  }
  return new Uint8Array(bytes);
}

// Generate TOTP code using Web Crypto API
async function generateTOTP(secret: string, timestamp: number = Date.now()): Promise<string> {
  const timeStep = Math.floor(timestamp / 1000 / 30);
  const timeBuffer = new ArrayBuffer(8);
  const timeView = new DataView(timeBuffer);
  timeView.setUint32(0, Math.floor(timeStep / 0x100000000));
  timeView.setUint32(4, timeStep & 0xffffffff);

  const keyBytes = base32Decode(secret);
  const cryptoKey = await crypto.subtle.importKey(
    "raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]
  );
  const hmac = await crypto.subtle.sign("HMAC", cryptoKey, timeBuffer);
  const hmacBytes = new Uint8Array(hmac);
  const offset = hmacBytes[hmacBytes.length - 1] & 0x0f;
  const binary = ((hmacBytes[offset] & 0x7f) << 24) | ((hmacBytes[offset + 1] & 0xff) << 16) | ((hmacBytes[offset + 2] & 0xff) << 8) | (hmacBytes[offset + 3] & 0xff);
  const code = binary % 1000000;
  return code.toString().padStart(6, "0");
}

// Verify TOTP with ±10 min window (±20 windows) — generous window for
// Arduino RTC drift and timezone mismatch
async function verifyTOTP(secret: string, code: string): Promise<boolean> {
  const now = Date.now();
  for (let offset = -20; offset <= 20; offset++) {
    const testTime = now + offset * 30 * 1000;
    const expected = await generateTOTP(secret, testTime);
    if (expected === code) return true;
  }
  return false;
}

// Generate random Base32 secret (32 chars)
function generateSecret(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let secret = "";
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < 32; i++) secret += chars[bytes[i] % 32];
  return secret;
}

// Generate backup codes
function generateBackupCodes(): string[] {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const codes: string[] = [];
  for (let i = 0; i < 10; i++) {
    let code = "";
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    for (let j = 0; j < 8; j++) code += chars[bytes[j] % chars.length];
    codes.push(code);
  }
  return codes;
}

// TOTP Setup — generate secret, verify, disable


// TOTP status


// Submit feedback/review from popup
app.post("/api/feedback", async (c) => {
  try {
    const body = await c.req.json();
    const id = "rev-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await c.env.DB.prepare(
      "INSERT INTO Review (id, customerName, companyName, rating, displayRating, reviewText, email, mobile, city, approved, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, body.name || "", body.company || "", body.rating || 5, body.rating || 5, body.reviewText || "", "", "", "", 0, body.source || "popup").run();
    return c.json({ ok: true, id });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════
// NEWSLETTER SUBSCRIBERS
// ═══════════════════════════════════════════════════════════════

// Public subscribe endpoint
app.post('/api/subscribe', async (c) => {
  try {
    const { email } = await c.req.json();
    if (!email || !email.includes('@')) return c.json({ error: 'Valid email required' }, 400);
    const id = 'sub-' + Date.now().toString(36);
    await c.env.DB.prepare(
      'INSERT OR IGNORE INTO Subscriber (id, email, subscribedAt, active) VALUES (?, ?, ?, 1)'
    ).bind(id, email.toLowerCase().trim(), Date.now()).run();
    return c.json({ ok: true, message: 'Subscribed successfully' });
  } catch (e) {
    return c.json({ error: (e as Error).message }, 500);
  }
});

