// ─────────────────────────────────────────────────────────────
// API helpers — all client-side. Points to the Hono Worker API.
// Override base URL with NEXT_PUBLIC_API_URL env var.
// ─────────────────────────────────────────────────────────────

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://vtse-api.vtse-rjt.workers.dev";

export async function fetchAPI<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<T>;
}

export async function postAPI<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json() as Promise<T>;
}

export { API_URL };

// Product image URL — builds the per-product image endpoint URL.
// The list endpoint returns imageUrl: "/api/products/:id/image"
// which serves the first image with 1-year browser caching.
export function getProductImageUrl(product: any): string | null {
  if (product.imageUrl) return `${API_URL}${product.imageUrl}`;
  if (Array.isArray(product.images) && product.images[0]) return product.images[0];
  return null;
}

// ─────────────────────────────────────────────────────────────
// Slugify — same algorithm as old site so URLs match exactly
// ─────────────────────────────────────────────────────────────
export function createSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
    .slice(0, 80);
}

// ─────────────────────────────────────────────────────────────
// YouTube URL → embed URL (handles watch?v=, youtu.be, /embed/, /shorts/)
// ─────────────────────────────────────────────────────────────
export function toYouTubeEmbed(raw: string): string | null {
  if (!raw || typeof raw !== "string") return null;
  const url = raw.trim();
  if (!url) return null;

  const embedMatch = url.match(/(?:youtube(?:-nocookie)?\.com)\/(?:embed\/)([A-Za-z0-9_-]{6,})/);
  if (embedMatch) return `https://www.youtube.com/embed/${embedMatch[1]}`;

  const shortMatch = url.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/);
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`;

  const shortsMatch = url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/);
  if (shortsMatch) return `https://www.youtube.com/embed/${shortsMatch[1]}`;

  const watchMatch = url.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
  if (watchMatch) return `https://www.youtube.com/embed/${watchMatch[1]}`;

  if (/^[A-Za-z0-9_-]{11}$/.test(url)) return `https://www.youtube.com/embed/${url}`;

  return url;
}
