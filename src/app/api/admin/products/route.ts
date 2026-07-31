import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";
import { ensureSeeded } from "@/lib/data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSeeded();
    const products = await db.product.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(products);
  } catch (e) {
    return NextResponse.json({ error: "Database error. Visit /api/setup to initialize." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  // Ensure JSON fields are arrays — preserve existing arrays, default to empty
  ["techSpecs", "keyFeatures", "seoHashtags", "images", "arImages", "faqs"].forEach((k) => {
    if (!data[k]) data[k] = [];
    if (!Array.isArray(data[k])) data[k] = [];
  });
  const created = await db.product.create({ data: { ...data, featured: data.featured ? 1 : 0, active: data.active !== false ? 1 : 0 } });
  notifyAdminUpdate("products");
  return NextResponse.json(created);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  // Ensure JSON fields are arrays — preserve existing arrays on edit
  ["techSpecs", "keyFeatures", "seoHashtags", "images", "arImages", "faqs"].forEach((k) => {
    if (!data[k]) data[k] = [];
    if (!Array.isArray(data[k])) data[k] = [];
  });
  if (typeof data.featured === "boolean") data.featured = data.featured ? 1 : 0;
  if (typeof data.active === "boolean") data.active = data.active ? 1 : 0;
  const updated = await db.product.update({ where: { id }, data });
  notifyAdminUpdate("products");
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await db.product.delete({ where: { id } });
  notifyAdminUpdate("products");
  return NextResponse.json({ ok: true });
}
