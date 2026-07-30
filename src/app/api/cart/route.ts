import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { customerName, companyName, mobile, email, gstNumber, items, totalItems } = body;
    if (!customerName || !mobile) {
      return NextResponse.json({ error: "Name and mobile are required" }, { status: 400 });
    }
    await db.cartRequest.create({
      data: {
        customerName,
        companyName: companyName || "",
        mobile,
        email: email || "",
        gstNumber: gstNumber || "",
        items: items || [],
        totalItems: totalItems || items?.length || 0,
        status: "pending",
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to submit" }, { status: 500 });
  }
}
