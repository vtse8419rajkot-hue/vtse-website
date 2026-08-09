import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";
import { ensureSeeded } from "@/lib/data";
import { generateAndSaveBlogFromProduct } from "@/lib/blog-generator";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // blog generation can take 20-30s with LLM

export async function GET() {
  try {
    await ensureSeeded();
    const products = await db.product.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(products);
  } catch (e) {
    return NextResponse.json({ error: "Database error. Visit /api/setup to initialize." }, { status: 500 });
  }
}

function normalizeArrayFields(data: any) {
  ["techSpecs", "keyFeatures", "seoHashtags", "images", "arImages", "faqs", "videos"].forEach((k) => {
    if (!data[k]) data[k] = [];
    if (!Array.isArray(data[k])) data[k] = [];
  });
  return data;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, generateBlog, ...data } = body;
  normalizeArrayFields(data);
  const created = await db.product.create({
    data: { ...data, featured: data.featured ? 1 : 0, active: data.active !== false ? 1 : 0 },
  });
  notifyAdminUpdate("products");

  // Auto-generate blog if admin ticked the checkbox
  let blogResult: any = null;
  if (generateBlog) {
    blogResult = await generateAndSaveBlogFromProduct({
      id: created.id,
      name: created.name,
      model: created.model,
      shortDesc: created.shortDesc,
      fullDesc: created.fullDesc,
      capacity: created.capacity,
      power: created.power,
      weight: created.weight,
      dimensions: created.dimensions,
      warranty: created.warranty,
      images: created.images,
      techSpecs: created.techSpecs,
      keyFeatures: created.keyFeatures,
      badge: created.badge,
    });
  }

  return NextResponse.json({ ...created, _blog: blogResult });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, generateBlog, ...data } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  normalizeArrayFields(data);
  if (typeof data.featured === "boolean") data.featured = data.featured ? 1 : 0;
  if (typeof data.active === "boolean") data.active = data.active ? 1 : 0;
  const updated = await db.product.update({ where: { id }, data });
  notifyAdminUpdate("products");

  // Auto-generate blog if admin ticked the checkbox on edit
  let blogResult: any = null;
  if (generateBlog) {
    blogResult = await generateAndSaveBlogFromProduct({
      id: updated.id,
      name: updated.name,
      model: updated.model,
      shortDesc: updated.shortDesc,
      fullDesc: updated.fullDesc,
      capacity: updated.capacity,
      power: updated.power,
      weight: updated.weight,
      dimensions: updated.dimensions,
      warranty: updated.warranty,
      images: updated.images,
      techSpecs: updated.techSpecs,
      keyFeatures: updated.keyFeatures,
      badge: updated.badge,
    });
  }

  return NextResponse.json({ ...updated, _blog: blogResult });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await db.product.delete({ where: { id } });
  notifyAdminUpdate("products");
  return NextResponse.json({ ok: true });
}
