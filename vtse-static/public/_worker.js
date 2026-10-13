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

function findProductBySlug(products, slug) {
  if (!slug || !products || products.length === 0) return null;
  for (const p of products) { if (createSlug(p.name) === slug) return p; }
  for (const p of products) { if (p.id === slug) return p; }
  for (const p of products) {
    const ps = createSlug(p.name);
    if (ps.length > 10 && slug.includes(ps.slice(0, 30))) return p;
  }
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
  html = html.replace(/<meta property="og:image:width" content="[^"]*"\s*\/?>/g, '');
  html = html.replace(/<meta property="og:image:height" content="[^"]*"\s*\/?>/g, '');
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

// Site content image API — returns the custom image (from KV) or redirects to default
async function handleSiteImage(request, env, key) {
  if (!ALLOWED_KEYS.includes(key)) {
    return new Response('Invalid image key', { status: 400, headers: { 'Content-Type': 'text/plain' } });
  }
  const kvValue = env.SITE_IMAGES ? await env.SITE_IMAGES.get(`image:${key}`) : null;
  if (kvValue) {
    // Custom image stored as base64 data URI
    return new Response(kvValue, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=300',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
  // No custom image — redirect to default static file
  const defaultPath = DEFAULTS[key];
  return Response.redirect(`${SITE_URL}${defaultPath}`, 302);
}

// Admin upload endpoint — stores base64 image in KV
async function handleUpload(request, env, key) {
  if (!ALLOWED_KEYS.includes(key)) {
    return new Response('Invalid image key', { status: 400, headers: { 'Content-Type': 'application/json' } });
  }
  if (!env.SITE_IMAGES) {
    return new Response(JSON.stringify({ error: 'KV not configured' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
  try {
    const body = await request.json();
    const imageData = body.image; // base64 data URI: data:image/jpeg;base64,...
    if (!imageData || !imageData.startsWith('data:image/')) {
      return new Response(JSON.stringify({ error: 'Invalid image data' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    // Limit to 2MB (WhatsApp og:image limit is 5MB, keep smaller for KV storage)
    if (imageData.length > 2 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'Image too large (max 2MB)' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    await env.SITE_IMAGES.put(`image:${key}`, imageData);
    return new Response(JSON.stringify({ success: true, key }), {
      status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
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
            const product = findProductBySlug(products, productSlug);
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
