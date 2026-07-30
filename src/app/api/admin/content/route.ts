import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const content = await db.siteContent.findUnique({ where: { id: "content-1" } });
  return NextResponse.json(content || {});
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const existing = await db.siteContent.findUnique({ where: { id: "content-1" } });
  if (existing) {
    const updated = await db.siteContent.update({ where: { id: "content-1" }, data: body });
    notifyAdminUpdate("content");
    return NextResponse.json(updated);
  }
  const created = await db.siteContent.create({ data: { id: "content-1", ...body } });
  notifyAdminUpdate("content");
  return NextResponse.json(created);
}
