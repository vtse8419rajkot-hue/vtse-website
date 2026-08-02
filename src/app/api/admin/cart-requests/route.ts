import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSeeded();
    // Fetch BOTH CartRequest and QuoteRequest tables
    const [cartItems, quoteItems] = await Promise.all([
      db.cartRequest.findMany({ orderBy: { id: "desc" } }),
      db.quoteRequest.findMany({ orderBy: { id: "desc" } }),
    ]);

    // Merge: QuoteRequest items (from cart lead popup + contact form)
    // Add a "type" field to distinguish
    const merged = [
      ...cartItems.map((item: any) => ({ ...item, type: "cart_checkout" })),
      ...quoteItems.map((item: any) => ({ ...item, type: item.message?.includes("Interested in:") ? "cart_lead" : "quote_form" })),
    ];

    // Sort by id descending (newest first)
    merged.sort((a, b) => String(b.id).localeCompare(String(a.id)));

    return NextResponse.json(merged);
  } catch (e) {
    console.error("Cart requests fetch error:", e);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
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
