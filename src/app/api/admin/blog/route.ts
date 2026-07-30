import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const items = await db.blog.findMany({ orderBy: { id: "desc" } });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  ["images", "specs", "features", "tags"].forEach((k) => {
    if (data[k] && !Array.isArray(data[k])) data[k] = [];
  });
  const created = await db.blog.create({ data: { ...data, featured: data.featured ? 1 : 0, active: data.active !== false ? 1 : 0 } });
  notifyAdminUpdate("blogs");
  return NextResponse.json(created);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  ["images", "specs", "features", "tags"].forEach((k) => {
    if (data[k] && !Array.isArray(data[k])) data[k] = [];
  });
  if (typeof data.featured === "boolean") data.featured = data.featured ? 1 : 0;
  if (typeof data.active === "boolean") data.active = data.active ? 1 : 0;
  const updated = await db.blog.update({ where: { id }, data });
  notifyAdminUpdate("blogs");
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await db.blog.delete({ where: { id } });
  notifyAdminUpdate("blogs");
  return NextResponse.json({ ok: true });
}
