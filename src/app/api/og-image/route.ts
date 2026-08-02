import { NextRequest, NextResponse } from "next/server";
import { getProductById } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dynamic OG Image — generates an SVG image with product name + model.
 * Used for WhatsApp/Facebook link previews when product images are base64.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const product = await getProductById(id);
  if (!product) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  // Create an SVG image with product info
  const name = (product.name || "VTSE Product").slice(0, 60);
  const model = product.model || "";
  const shortDesc = (product.shortDesc || "").slice(0, 100);
  const capacity = product.capacity || "";
  const power = product.power || "";

  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0a4f4f"/>
      <stop offset="50%" style="stop-color:#0d6b6b"/>
      <stop offset="100%" style="stop-color:#062f2f"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="40" y="40" width="1120" height="550" fill="none" stroke="#d4af37" stroke-width="3" rx="20"/>
  <text x="600" y="120" font-family="Arial, sans-serif" font-size="28" fill="#d4af37" text-anchor="middle" font-weight="bold">VTSE — Vishvakarma Techno Steel Equipments</text>
  <text x="600" y="200" font-family="Arial, sans-serif" font-size="42" fill="white" text-anchor="middle" font-weight="bold">${escapeXml(name)}</text>
  <text x="600" y="260" font-family="Arial, sans-serif" font-size="28" fill="#14a4a4" text-anchor="middle">Model: ${escapeXml(model)}</text>
  <text x="600" y="340" font-family="Arial, sans-serif" font-size="24" fill="white" text-anchor="middle">${escapeXml(capacity)} | ${escapeXml(power)}</text>
  <text x="600" y="420" font-family="Arial, sans-serif" font-size="20" fill="#a0c0c0" text-anchor="middle">${escapeXml(shortDesc)}</text>
  <text x="600" y="510" font-family="Arial, sans-serif" font-size="18" fill="#d4af37" text-anchor="middle">ISO 9001:2015 Certified | SS 304 | Made in India</text>
  <text x="600" y="550" font-family="Arial, sans-serif" font-size="16" fill="#80a0a0" text-anchor="middle">www.vke-vidhi.com</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
