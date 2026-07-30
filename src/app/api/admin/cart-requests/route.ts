import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const items = await db.cartRequest.findMany({ orderBy: { id: "desc" } });
  return NextResponse.json(items);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, status, adminNotes } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  const data: any = {};
  if (status) data.status = status;
  if (adminNotes !== undefined) data.adminNotes = adminNotes;
  const updated = await db.cartRequest.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await db.cartRequest.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
