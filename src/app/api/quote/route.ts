import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, company, email, mobile, gst, city, message, productId } = body;
    if (!mobile) {
      return NextResponse.json({ error: "Mobile number is required" }, { status: 400 });
    }
    // Generate ID manually (in case DB needs it)
    const id = "quote-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    // Use raw SQL INSERT to avoid any wrapper issues
    await db.$executeRaw(
      `INSERT INTO "QuoteRequest" (id, name, company, email, mobile, gst, city, message, "productId", status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      name || "Cart Lead",
      company || "",
      email || "",
      mobile,
      gst || "",
      city || "",
      message || "",
      productId || "",
      "pending"
    );
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    console.error("Quote submit error:", e);
    return NextResponse.json({ error: "Failed to submit: " + (e as Error).message }, { status: 500 });
  }
}
