import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const items = await db.seoSetting.findMany({});
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  ["robotsIndex", "robotsFollow"].forEach((k) => {
    if (typeof data[k] === "boolean") data[k] = data[k] ? 1 : 0;
  });
  const created = await db.seoSetting.create({ data });
  notifyAdminUpdate("seo");
  return NextResponse.json(created);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });
  ["robotsIndex", "robotsFollow"].forEach((k) => {
    if (typeof data[k] === "boolean") data[k] = data[k] ? 1 : 0;
  });
  const updated = await db.seoSetting.update({ where: { id }, data });
  notifyAdminUpdate("seo");
  return NextResponse.json(updated);
}
