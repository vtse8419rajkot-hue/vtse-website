import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate, type SyncSection } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED = [
  "socialLink", "certificate", "aiTraining", "faq", "footerContact", "Category", "Product",
] as const;

const SECTION_MAP: Record<string, SyncSection> = {
  socialLink: "social",
  certificate: "certificates",
  aiTraining: "ai-training",
  faq: "faqs",
  footerContact: "footer-contacts",
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const table = searchParams.get("table");
  if (!table) return NextResponse.json({ error: "table required" }, { status: 400 });
  // Use the model based on table name
  const model = (db as any)[camelCase(table)];
  if (!model) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
  try {
    // Try with order column first; if it fails, fetch without orderBy
    let items;
    try {
      items = await model.findMany({ orderBy: { order: "asc" } });
    } catch {
      items = await model.findMany({});
    }
    return NextResponse.json(items);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { table, data } = body;
  const model = (db as any)[camelCase(table)];
  if (!model) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
  // Convert booleans for active
  if (typeof data.active === "boolean") data.active = data.active ? 1 : 0;
  const created = await model.create({ data });
  if (SECTION_MAP[table]) notifyAdminUpdate(SECTION_MAP[table]);
  return NextResponse.json(created);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { table, data } = body;
  const { id, ...rest } = data;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  const model = (db as any)[camelCase(table)];
  if (!model) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
  if (typeof rest.active === "boolean") rest.active = rest.active ? 1 : 0;
  const updated = await model.update({ where: { id }, data: rest });
  if (SECTION_MAP[table]) notifyAdminUpdate(SECTION_MAP[table]);
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const table = searchParams.get("table");
  const id = searchParams.get("id");
  if (!table || !id) return NextResponse.json({ error: "table and id required" }, { status: 400 });
  const model = (db as any)[camelCase(table)];
  if (!model) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
  await model.delete({ where: { id } });
  if (SECTION_MAP[table]) notifyAdminUpdate(SECTION_MAP[table]);
  return NextResponse.json({ ok: true });
}

function camelCase(s: string): string {
  // socialLink -> socialLink, faq -> faq
  return s.charAt(0).toLowerCase() + s.slice(1);
}
