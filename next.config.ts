import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false, // Hide x-powered-by header (security)
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Allow large request bodies for base64 image uploads
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
  // Redirect old/common 404 paths to correct pages (prevents Google 404 errors)
  async redirects() {
    return [
      // Old product listing paths → /machines (canonical product catalog)
      { source: "/products", destination: "/machines", permanent: true },
      { source: "/product", destination: "/machines", permanent: true },
      // Old category paths → homepage has category section
      { source: "/category", destination: "/#categories", permanent: true },
      { source: "/categories", destination: "/#categories", permanent: true },
      // Old info pages → homepage sections (anchor links)
      { source: "/about", destination: "/#about", permanent: true },
      { source: "/contact", destination: "/#contact", permanent: true },
      { source: "/faq", destination: "/#faq", permanent: true },
      // Auth/admin paths → homepage (admin accessed via 5-click logo)
      { source: "/admin", destination: "/", permanent: true },
      { source: "/dashboard", destination: "/", permanent: true },
      { source: "/login", destination: "/", permanent: true },
      // E-commerce paths → homepage (cart is a drawer, not a page)
      { source: "/cart", destination: "/", permanent: true },
      { source: "/checkout", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Frame-Options", value: "ALLOWALL" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "unsafe-none" },
          { key: "Cross-Origin-Resource-Policy", value: "cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: https: blob:",
              "font-src 'self' data: https://fonts.gstatic.com",
              "connect-src 'self' https: wss:",
              "frame-src 'self' https://www.google.com https://maps.google.com https://*.youtube.com https://*.youtube-nocookie.com https://www.google.com/maps https://www.openstreetmap.org",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self' https://wa.me",
              "frame-ancestors 'self'",
              "upgrade-insecure-requests",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
