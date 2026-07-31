import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const { rating, actualRating, feedback, name, email } = await req.json();
    // Store as a review with smart rating display
    await db.review.create({
      data: {
        id: "rev-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        customerName: name || "Anonymous",
        companyName: "",
        rating: actualRating || rating,
        displayRating: rating, // smart rating already applied
        reviewText: feedback,
        email: email || "",
        mobile: "",
        city: "",
        approved: 0, // pending approval
        source: "popup",
      },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}
