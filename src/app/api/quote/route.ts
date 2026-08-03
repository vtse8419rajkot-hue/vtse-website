import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { quoteSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Zod input validation
    const validation = quoteSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.errors[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { name, company, email, mobile, gst, city, message } = validation.data;
    const id = "quote-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

    await db.$executeRaw(
      `INSERT INTO "QuoteRequest" (id, name, company, email, mobile, gst, city, message, "productId", status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
      id,
      name || "Cart Lead",
      company || "",
      email || "",
      mobile,
      gst || "",
      city || "",
      message || "",
      "pending"
    );
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    console.error("Quote submit error:", e);
    return NextResponse.json({ error: "Failed to submit" }, { status: 500 });
  }
}
