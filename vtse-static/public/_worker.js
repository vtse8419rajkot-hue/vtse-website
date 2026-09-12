// ═══════════════════════════════════════════════════════════════
// Cloudflare Pages Advanced Mode Worker (VTSE static site)
// ═══════════════════════════════════════════════════════════════
// Responsibilities:
//   1. Block direct /admin access without the vtse_admin_access cookie
//      (admin entry is via the 5-click logo trigger which sets the cookie)
//   2. Map dynamic routes (/product/<slug>, /category/<id>, /blog/<id>)
//      to the prerendered __any__ HTML, PRESERVING the original URL
//      so window.location.pathname returns the real path the user visited.
//   3. Pass everything else through to the static asset handler.
// ═══════════════════════════════════════════════════════════════

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const cookies = request.headers.get('cookie') || '';

    // 1) Admin protection — block direct /admin access without access cookie
    if (path === '/admin' || path.startsWith('/admin/')) {
      const hasAccess = cookies
        .split(';')
        .some((c) => c.trim() === 'vtse_admin_access=1');
      if (!hasAccess) {
        return Response.redirect(url.origin + '/', 302);
      }
    }

    // 2) Dynamic route → prerendered __any__ directory (URL preserved)
    //    Skip rewriting for paths that already contain __any__ to avoid loops.
    let target = null;

    if (path.startsWith('/product/') && !path.includes('/__any__')) {
      const slug = path.slice('/product/'.length).replace(/\/+$/, '');
      if (slug) {
        target = '/product/__any__/';
      }
    } else if (path.startsWith('/blog/') && !path.includes('/__any__')) {
      const id = path.slice('/blog/'.length).replace(/\/+$/, '');
      if (id) {
        target = '/blog/__any__/';
      }
    } else if (path.startsWith('/category/') && !path.includes('/__any__')) {
      const rest = path.slice('/category/'.length).replace(/\/+$/, '');
      const parts = rest.split('/').filter(Boolean);
      if (parts.length === 1) {
        // Main category:  /category/<mainId>
        target = '/category/__any__/';
      } else if (parts.length === 2) {
        // Sub category:   /category/<mainId>/<subId>
        target = '/category/__any__/__any__/';
      } else if (parts.length >= 3) {
        // Sub-sub category: /category/<mainId>/<subId>/<subSubId>
        target = '/category/__any__/__any__/__any__/';
      }
    }

    if (target) {
      // Fetch the prerendered asset. Follow any internal redirects (clean-URL
      // enforcement) so the __any__ path NEVER leaks to the browser's address bar.
      const baseReq = new Request(
        new URL(target, url.origin).toString(),
        request,
      );
      let resp = await env.ASSETS.fetch(baseReq);
      let redirects = 0;
      while (resp.status >= 300 && resp.status < 400 && redirects < 5) {
        const loc = resp.headers.get('location');
        if (!loc) break;
        const nextUrl = new URL(loc, url.origin).toString();
        resp = await env.ASSETS.fetch(new Request(nextUrl, request));
        redirects++;
      }
      // Strip any redirect headers so the browser keeps the original URL
      const headers = new Headers(resp.headers);
      headers.delete('location');
      return new Response(resp.body, {
        status: resp.status,
        statusText: resp.statusText,
        headers,
      });
    }

    // 3) Default — pass through to Pages static asset handler
    return env.ASSETS.fetch(request);
  },
};
