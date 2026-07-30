import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const items = await db.review.findMany({ orderBy: { rating: "desc" } });
  return NextResponse.json(items);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, approved } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  const updated = await db.review.update({ where: { id }, data: { approved: approved ? 1 : 0 } });
  notifyAdminUpdate("reviews");
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await db.review.delete({ where: { id } });
  notifyAdminUpdate("reviews");
  return NextResponse.json({ ok: true });
}
