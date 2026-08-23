// Server component for the dynamic /product/[slug]/ route.
//
// Static-export friendly: we pre-render a SINGLE placeholder slug
// (`__any__`) so Next.js emits `/product/__any__/index.html`. The
// `public/_redirects` file (copied to `out/_redirects`) rewrites any
// `/product/<slug>/` URL to that file (status 200, URL unchanged).
//
// The actual product is fetched CLIENT-SIDE by ProductDetailClient
// via useParams().slug + fetchAPI().

export async function generateStaticParams() {
  return [{ slug: "__any__" }];
}

import ProductDetailClient from "./ProductDetailClient";

export default function Page() {
  return <ProductDetailClient />;
}
