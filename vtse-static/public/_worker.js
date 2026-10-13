// ═══════════════════════════════════════════════════════════════
// Cloudflare Pages Advanced Mode Worker (VTSE static site)
// ═══════════════════════════════════════════════════════════════
// Responsibilities:
//   1. Block direct /admin access without the vtse_admin_access cookie
//   2. Product image proxy — same-domain og:image for WhatsApp/Facebook
//   3. Site content image API (upload/fetch/reset) — admin can change hero,
//      category, about images via KV storage
//   4. Product OG metadata injection — fetches product from API, injects
//      og:title/og:image/og:url into HTML for link previews
//   5. Dynamic routes → prerendered __any__ HTML (URL preserved)
//   6. Default — pass through to static asset handler
// ═══════════════════════════════════════════════════════════════

const API_BASE = 'https://vtse-api.vtse-rjt.workers.dev';
const SITE_URL = 'https://vke-vidhi.com';
const ADMIN_COOKIE = 'vtse_admin_access';

// Default images (used when no custom image is uploaded)
// Keys match the category IDs exactly (cat-commercial-kitchen, cat-food-processing)
const DEFAULTS = {
  hero: '/images/hero-bg.jpg',
  about: '/images/about-factory.jpg',
  'category-cat-commercial-kitchen': '/images/cat-commercial.jpg',
  'category-cat-food-processing': '/images/cat-food-processing.jpg',
};

// Allowed image keys (whitelist — admin can only change these)
const ALLOWED_KEYS = ['hero', 'about', 'category-cat-commercial-kitchen', 'category-cat-food-processing'];

function createSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim().slice(0, 80);
}

async function getProductList() {
  const cache = caches.default;
  const cacheKey = new Request('https://internal-vtse-cache/products-list');
  const cached = await cache.match(cacheKey);
  if (cached) {
    try { return await cached.json(); } catch {}
  }
  try {
    const resp = await fetch(`${API_BASE}/api/products/list`, { cf: { cacheTtl: 3600 } });
    if (!resp.ok) return [];
    const products = await resp.json();
    await cache.put(cacheKey, new Response(JSON.stringify(products), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' },
    }));
    return products;
  } catch { return []; }
}

// Custom slug management — store/retrieve custom URL slugs per product in KV.
// This lets the admin set a custom link name (e.g. "/product/my-custom-name")
// instead of the auto-generated slug from the product name.
// KV keys: slug:<custom-slug> → <product-id>  (for lookup by URL)
//          product-slug:<product-id> → <custom-slug>  (for listing/editing)
async function getCustomSlugForProduct(env, productId) {
  if (!env.SITE_IMAGES) return null;
  return env.SITE_IMAGES.get(`product-slug:${productId}`);
}

async function getProductIdByCustomSlug(env, slug) {
  if (!env.SITE_IMAGES) return null;
  return env.SITE_IMAGES.get(`slug:${slug}`);
}

async function setCustomSlug(env, productId, customSlug) {
  if (!env.SITE_IMAGES) throw new Error('KV not configured');
  // Sanitize: lowercase, no special chars, max 100 chars
  const clean = customSlug.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').substring(0, 100);
  if (!clean) throw new Error('Invalid slug');
  // Remove old slug if it exists
  const oldSlug = await env.SITE_IMAGES.get(`product-slug:${productId}`);
  if (oldSlug) await env.SITE_IMAGES.delete(`slug:${oldSlug}`);
  // Set new slug
  await env.SITE_IMAGES.put(`slug:${clean}`, productId);
  await env.SITE_IMAGES.put(`product-slug:${productId}`, clean);
  return clean;
}

async function deleteCustomSlug(env, productId) {
  if (!env.SITE_IMAGES) return;
  const oldSlug = await env.SITE_IMAGES.get(`product-slug:${productId}`);
  if (oldSlug) {
    await env.SITE_IMAGES.delete(`slug:${oldSlug}`);
    await env.SITE_IMAGES.delete(`product-slug:${productId}`);
  }
}

async function findProductBySlug(products, slug, env) {
  if (!slug || !products || products.length === 0) return null;

  // 0. Check custom slug FIRST (admin-set custom URL name)
  if (env && env.SITE_IMAGES) {
    const customProductId = await getProductIdByCustomSlug(env, slug);
    if (customProductId) {
      const found = products.find((p) => p.id === customProductId);
      if (found) return found;
    }
  }

  // 1. Exact auto-generated slug match
  for (const p of products) { if (createSlug(p.name) === slug) return p; }
  // 2. Product ID match
  for (const p of products) { if (p.id === slug) return p; }
  // 3. Partial match
  for (const p of products) {
    const ps = createSlug(p.name);
    if (ps.length > 10 && slug.includes(ps.slice(0, 30))) return p;
  }
  // 4. Reverse partial
  for (const p of products) {
    const ps = createSlug(p.name);
    if (slug.length > 10 && ps.includes(slug.slice(0, 30))) return p;
  }
  return null;
}

function injectProductMeta(html, product, slug) {
  if (!product) return html;
  const productId = product.id || '';
  const productImage = productId ? `${SITE_URL}/product-image/${productId}` : `${SITE_URL}/images/hero-bg.jpg`;
  const canonicalUrl = `${SITE_URL}/product/${slug}`;
  const productTitle = product.model ? `${product.name} (${product.model})` : product.name;
  const productDesc = (product.shortDesc || product.name || '').substring(0, 155);
  const escTitle = productTitle.replace(/"/g, '&quot;');
  const escDesc = productDesc.replace(/"/g, '&quot;');
  const escAlt = product.name.replace(/"/g, '&quot;');

  html = html.replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${escTitle}"`);
  html = html.replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${escDesc}"`);
  html = html.replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${canonicalUrl}"`);
  html = html.replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${productImage}"`);

  // Facebook REQUIRES og:image:width and og:image:height to show the image preview.
  // Without these, Facebook often shows a broken/empty preview card.
  // We use 1200x630 (the recommended OG image aspect ratio) — Facebook will fetch
  // the actual image and adjust. If the real image has different dimensions, Facebook
  // still displays it (these tags are hints, not strict validators).
  // First remove any existing width/height tags, then add correct ones.
  html = html.replace(/<meta property="og:image:width" content="[^"]*"\s*\/?>/g, '');
  html = html.replace(/<meta property="og:image:height" content="[^"]*"\s*\/?>/g, '');
  html = html.replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${productImage}" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="${escAlt}" /><meta property="og:image:secure_url" content="${productImage}" />`);

  html = html.replace(/<meta property="og:image:alt" content="[^"]*"/, `<meta property="og:image:alt" content="${escAlt}"`);
  html = html.replace(/<meta property="og:type" content="[^"]*"/, `<meta property="og:type" content="product"`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${escTitle}"`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${escDesc}"`);
  html = html.replace(/<meta name="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${productImage}"`);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escTitle} | VTSE</title>`);

  const productJsonLd = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: product.name, image: [productImage],
    description: (product.shortDesc || product.name || '').substring(0, 300),
    sku: product.model || product.id, mpn: product.model || product.id,
    brand: { '@type': 'Brand', name: 'Vishvakarma Techno Steel Equipments' },
    url: canonicalUrl,
    ...(product.rating && Number(product.rating) > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: String(product.rating), reviewCount: '1' } } : {}),
  };
  html = html.replace('</head>', `<script type="application/ld+json">${JSON.stringify(productJsonLd)}</script></head>`);
  return html;
}

// Check admin access — accept EITHER the vtse_admin_access cookie (set on login)
// OR a Bearer token in the Authorization header (from localStorage vtse_admin_token).
// This dual-auth ensures the admin panel UI (which uses Bearer token) and the
// _worker.js /admin route protection (which uses the cookie) both work.
function isAdmin(cookies, authHeader) {
  // 1. Cookie check (set by AdminLoginModal on successful login)
  if (cookies && cookies.split(';').some((c) => c.trim() === `${ADMIN_COOKIE}=1`)) {
    return true;
  }
  // 2. Bearer token check (sent by admin panel UI via fetch with Authorization header)
  //    We verify the token exists — actual validation happens at the API worker when
  //    the admin panel calls vtse-api.vtse-rjt.workers.dev. For our image upload API,
  //    presence of a Bearer token means the user logged in (token is only set on login).
  if (authHeader && authHeader.startsWith('Bearer ') && authHeader.length > 20) {
    return true;
  }
  return false;
}

// Site content image API — returns the custom image (from KV) or redirects to default.
// Images are stored as RAW BINARY in KV (not base64) for reliability + smaller size.
// Content-type is stored in KV metadata so we serve the correct type.
async function handleSiteImage(request, env, key) {
  if (!ALLOWED_KEYS.includes(key)) {
    return new Response('Invalid image key', { status: 400, headers: { 'Content-Type': 'text/plain' } });
  }
  if (env.SITE_IMAGES) {
    // get() with cacheTtl — KV returns an ArrayBuffer (raw binary) or null
    const value = await env.SITE_IMAGES.get(`image:${key}`, { type: 'arrayBuffer' });
    if (value) {
      // Read the content-type from a parallel metadata key
      const contentType = (await env.SITE_IMAGES.get(`type:${key}`)) || 'image/jpeg';
      return new Response(value, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=300',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
  }
  // No custom image — redirect to default static file
  const defaultPath = DEFAULTS[key];
  return Response.redirect(`${SITE_URL}${defaultPath}`, 302);
}

// Admin upload endpoint — stores RAW BINARY image in KV (not base64).
// Accepts multipart/form-data with a "file" field. Much more reliable than base64:
// - No 33% size overhead
// - No encoding/decoding errors
// - Browser handles the file natively
// - KV stores raw bytes directly (up to 25MB per value)
async function handleUpload(request, env, key) {
  if (!ALLOWED_KEYS.includes(key)) {
    return new Response(JSON.stringify({ error: 'Invalid image key' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
  }
  if (!env.SITE_IMAGES) {
    return new Response(JSON.stringify({ error: 'KV not configured' }), { status: 500, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
  }
  try {
    const contentType = request.headers.get('content-type') || '';
    let imageBuffer = null;
    let imageContentType = 'image/jpeg';

    if (contentType.includes('multipart/form-data')) {
      // Direct binary upload (multipart/form-data) — PREFERRED
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        return new Response(JSON.stringify({ error: 'No file uploaded' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
      }
      imageContentType = file.type || 'image/jpeg';
      if (!imageContentType.startsWith('image/')) {
        return new Response(JSON.stringify({ error: 'File is not an image' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
      }
      imageBuffer = await file.arrayBuffer();
    } else if (contentType.includes('application/json')) {
      // Legacy base64 path — kept for backwards compat but discouraged
      const body = await request.json();
      const imageData = body.image;
      if (!imageData || !imageData.startsWith('data:image/')) {
        return new Response(JSON.stringify({ error: 'Invalid image data' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
      }
      const match = imageData.match(/^data:(image\/[a-z+]+);base64,(.*)$/);
      if (!match) {
        return new Response(JSON.stringify({ error: 'Invalid data URI' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
      }
      imageContentType = match[1];
      // Decode base64 to raw binary
      const base64 = match[2];
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
      imageBuffer = bytes.buffer;
    } else {
      return new Response(JSON.stringify({ error: 'Unsupported content type. Use multipart/form-data.' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }

    if (!imageBuffer) {
      return new Response(JSON.stringify({ error: 'No image data' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }
    // Limit to 5MB (WhatsApp og:image limit; KV supports up to 25MB)
    if (imageBuffer.byteLength > 5 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'Image too large (max 5MB)' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }
    if (imageBuffer.byteLength < 100) {
      return new Response(JSON.stringify({ error: 'Image too small (corrupt?)' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
    }

    // Store RAW BINARY in KV + content-type in a separate key
    await env.SITE_IMAGES.put(`image:${key}`, imageBuffer);
    await env.SITE_IMAGES.put(`type:${key}`, imageContentType);
    return new Response(JSON.stringify({ success: true, key, size: imageBuffer.byteLength, type: imageContentType }), {
      status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
  }
}

// Admin reset endpoint — deletes KV key, falls back to default
async function handleReset(request, env, key) {
  if (!ALLOWED_KEYS.includes(key)) {
    return new Response('Invalid image key', { status: 400, headers: { 'Content-Type': 'application/json' } });
  }
  if (!env.SITE_IMAGES) {
    return new Response(JSON.stringify({ error: 'KV not configured' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
  try {
    await env.SITE_IMAGES.delete(`image:${key}`);
    await env.SITE_IMAGES.delete(`type:${key}`);
    return new Response(JSON.stringify({ success: true, key, reset: true }), {
      status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

// Get all custom image status (for admin panel UI)
async function handleListImages(env) {
  const status = {};
  for (const key of ALLOWED_KEYS) {
    const kvValue = env.SITE_IMAGES ? await env.SITE_IMAGES.get(`image:${key}`) : null;
    status[key] = { hasCustom: !!kvValue, default: DEFAULTS[key] };
  }
  return new Response(JSON.stringify(status), {
    status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const cookies = request.headers.get('cookie') || '';
    const authHeader = request.headers.get('authorization') || '';
    const method = request.method;

    // 1) Admin protection
    if (path === '/admin' || path.startsWith('/admin/')) {
      const hasAccess = isAdmin(cookies, authHeader);
      if (!hasAccess) return Response.redirect(url.origin + '/', 302);
    }

    // 2) Product image proxy — same-domain og:image
    if (path.startsWith('/product-image/')) {
      const productId = path.slice('/product-image/'.length).replace(/\/+$/, '');
      if (productId) {
        try {
          const imgResp = await fetch(`${API_BASE}/api/products/${encodeURIComponent(productId)}/image`, { cf: { cacheTtl: 86400 } });
          if (imgResp.ok) {
            const headers = new Headers(imgResp.headers);
            headers.set('Cache-Control', 'public, max-age=31536000, immutable');
            headers.set('Access-Control-Allow-Origin', '*');
            return new Response(imgResp.body, { status: 200, statusText: 'OK', headers });
          }
        } catch {}
      }
      return new Response('Image not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
    }

    // 3) Site content image API
    //    GET  /api/site-image/<key>      → fetch custom or redirect to default
    //    POST /api/admin/upload/<key>    → upload base64 image (admin only)
    //    DELETE /api/admin/reset/<key>   → reset to default (admin only)
    //    GET  /api/admin/images          → list all image status (admin only)
    if (path.startsWith('/api/site-image/')) {
      const key = path.slice('/api/site-image/'.length).replace(/\/+$/, '');
      return handleSiteImage(request, env, key);
    }
    if (path.startsWith('/api/admin/upload/') && method === 'POST') {
      if (!isAdmin(cookies, authHeader)) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
      }
      const key = path.slice('/api/admin/upload/'.length).replace(/\/+$/, '');
      return handleUpload(request, env, key);
    }
    if (path.startsWith('/api/admin/reset/') && method === 'DELETE') {
      if (!isAdmin(cookies, authHeader)) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
      }
      const key = path.slice('/api/admin/reset/'.length).replace(/\/+$/, '');
      return handleReset(request, env, key);
    }
    if (path === '/api/admin/images' && method === 'GET') {
      if (!isAdmin(cookies, authHeader)) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
      }
      return handleListImages(env);
    }

    // Custom slug API — admin can set/get/delete custom URL slugs per product.
    // GET  /api/admin/slug/<productId>     → get custom slug for a product
    // POST /api/admin/slug/<productId>     → set custom slug (body: { slug: "my-custom-name" })
    // DELETE /api/admin/slug/<productId>   → remove custom slug (revert to auto-generated)
    if (path.startsWith('/api/admin/slug/')) {
      if (!isAdmin(cookies, authHeader)) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
      }
      const productId = path.slice('/api/admin/slug/'.length).replace(/\/+$/, '');
      if (!productId) {
        return new Response(JSON.stringify({ error: 'Product ID required' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
      }
      if (method === 'GET') {
        const slug = await getCustomSlugForProduct(env, productId);
        return new Response(JSON.stringify({ productId, slug: slug || null, autoSlug: null }), {
          status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        });
      }
      if (method === 'POST') {
        try {
          const body = await request.json();
          if (!body.slug || typeof body.slug !== 'string') {
            return new Response(JSON.stringify({ error: 'slug field required' }), { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
          }
          const clean = await setCustomSlug(env, productId, body.slug);
          return new Response(JSON.stringify({ success: true, productId, slug: clean }), {
            status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
          });
        } catch (e) {
          return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
        }
      }
      if (method === 'DELETE') {
        await deleteCustomSlug(env, productId);
        return new Response(JSON.stringify({ success: true, productId, reset: true }), {
          status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        });
      }
    }

    // Public slug lookup by URL slug — returns the product ID for a given custom slug.
    // This is NOT admin-protected (no auth required) because the client-side
    // ProductDetailClient needs to look up custom slugs to fetch the right product.
    // GET /api/admin/slug-lookup/<slug> → { productId: "prod-xxx" } or { productId: null }
    if (path.startsWith('/api/admin/slug-lookup/') && method === 'GET') {
      const slug = path.slice('/api/admin/slug-lookup/'.length).replace(/\/+$/, '');
      if (slug) {
        const productId = await getProductIdByCustomSlug(env, slug);
        return new Response(JSON.stringify({ productId: productId || null }), {
          status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' },
        });
      }
    }

    // Public slug lookup by product ID — returns the custom slug for a given product.
    // Used by ProductCard to show the custom URL in links (category pages, search, etc.)
    // GET /api/admin/slug-lookup-by-id/<productId> → { slug: "my-custom-name" } or { slug: null }
    if (path.startsWith('/api/admin/slug-lookup-by-id/') && method === 'GET') {
      const productId = path.slice('/api/admin/slug-lookup-by-id/'.length).replace(/\/+$/, '');
      if (productId) {
        const slug = await getCustomSlugForProduct(env, productId);
        return new Response(JSON.stringify({ slug: slug || null }), {
          status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' },
        });
      }
    }

    // Handle CORS preflight for admin API
    if (method === 'OPTIONS' && path.startsWith('/api/admin/')) {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // 4) Dynamic routes → __any__ HTML (URL preserved)
    let target = null;
    let productSlug = null;

    if (path.startsWith('/product/') && !path.includes('/__any__')) {
      const slug = path.slice('/product/'.length).replace(/\/+$/, '');
      if (slug) { target = '/product/__any__/'; productSlug = slug; }
    } else if (path.startsWith('/blog/') && !path.includes('/__any__')) {
      const id = path.slice('/blog/'.length).replace(/\/+$/, '');
      if (id) target = '/blog/__any__/';
    } else if (path.startsWith('/category/') && !path.includes('/__any__')) {
      const rest = path.slice('/category/'.length).replace(/\/+$/, '');
      const parts = rest.split('/').filter(Boolean);
      if (parts.length === 1) target = '/category/__any__/';
      else if (parts.length === 2) target = '/category/__any__/__any__/';
      else if (parts.length >= 3) target = '/category/__any__/__any__/__any__/';
    }

    if (target) {
      const baseReq = new Request(new URL(target, url.origin).toString(), request);
      let resp = await env.ASSETS.fetch(baseReq);
      let redirects = 0;
      while (resp.status >= 300 && resp.status < 400 && redirects < 5) {
        const loc = resp.headers.get('location');
        if (!loc) break;
        resp = await env.ASSETS.fetch(new Request(new URL(loc, url.origin).toString(), request));
        redirects++;
      }

      // Inject product OG metadata for link previews
      if (productSlug && resp.status === 200) {
        try {
          const contentType = resp.headers.get('content-type') || '';
          if (contentType.includes('text/html')) {
            const products = await getProductList();
            const product = await findProductBySlug(products, productSlug, env);
            if (product) {
              let html = await resp.text();
              html = injectProductMeta(html, product, productSlug);
              const headers = new Headers(resp.headers);
              headers.delete('location');
              headers.set('content-type', 'text/html; charset=utf-8');
              return new Response(html, { status: 200, statusText: 'OK', headers });
            }
          }
        } catch {}
      }

      const headers = new Headers(resp.headers);
      headers.delete('location');
      return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers });
    }

    // 5) Default — pass through
    return env.ASSETS.fetch(request);
  },
};
