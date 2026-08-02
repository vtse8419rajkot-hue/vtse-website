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
    await db.quoteRequest.create({
      data: {
        name: name || "Cart Lead",
        company: company || "",
        email: email || "",
        mobile,
        gst: gst || "",
        city: city || "",
        message: message || "",
        productId: productId || "",
        status: "pending",
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to submit" }, { status: 500 });
  }
}
