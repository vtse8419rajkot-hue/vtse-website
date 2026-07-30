import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";
import { ensureSeeded } from "@/lib/data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    // Auto-seed if database is empty (fixes categories not showing on Vercel)
    await ensureSeeded();
    const cats = await db.category.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(cats);
  } catch (e) {
    console.error("Categories fetch error:", e);
    return NextResponse.json(
      { error: "Database error: " + (e as Error).message + ". Visit /api/setup to initialize." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  const created = await db.category.create({ data });
  notifyAdminUpdate("categories");
  return NextResponse.json(created);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  const updated = await db.category.update({ where: { id }, data });
  notifyAdminUpdate("categories");
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await db.category.delete({ where: { id } });
  notifyAdminUpdate("categories");
  return NextResponse.json({ ok: true });
}
