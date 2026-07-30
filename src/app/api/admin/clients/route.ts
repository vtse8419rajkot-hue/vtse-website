import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const items = await db.client.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  const created = await db.client.create({ data: { ...data, active: data.active !== false ? 1 : 0 } });
  notifyAdminUpdate("clients");
  return NextResponse.json(created);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  if (typeof data.active === "boolean") data.active = data.active ? 1 : 0;
  const updated = await db.client.update({ where: { id }, data });
  notifyAdminUpdate("clients");
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  await db.client.delete({ where: { id } });
  notifyAdminUpdate("clients");
  return NextResponse.json({ ok: true });
}
