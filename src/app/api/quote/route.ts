import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { quoteSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Zod input validation — if fails, still accept but sanitize
    const validation = quoteSchema.safeParse(body);
    const data = validation.success ? validation.data : {
      name: String(body.name || "Cart Lead").slice(0, 100),
      mobile: String(body.mobile || "").slice(0, 15),
      company: String(body.company || "").slice(0, 100),
      email: String(body.email || "").slice(0, 100),
      gst: String(body.gst || "").slice(0, 20),
      city: String(body.city || "").slice(0, 100),
      message: String(body.message || "").slice(0, 1000),
    };

    if (!data.mobile || data.mobile.replace(/\D/g, "").length < 10) {
      return NextResponse.json(
        { error: "Valid mobile number is required" },
        { status: 400 }
      );
    }

    const id = "quote-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

    await db.$executeRaw(
      `INSERT INTO "QuoteRequest" (id, name, company, email, mobile, gst, city, message, "productId", status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
      id,
      data.name || "Cart Lead",
      data.company || "",
      data.email || "",
      data.mobile,
      data.gst || "",
      data.city || "",
      data.message || "",
      "pending"
    );
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    console.error("Quote submit error:", e);
    return NextResponse.json({ error: "Failed to submit: " + (e as Error).message }, { status: 500 });
  }
}
