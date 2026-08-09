import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Reset view counts for all products (or a specific product via ?id=).
 * Sets viewCount back to 0 so admin can start fresh tracking.
 */
export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (id) {
      // Reset single product
      await db.$executeRaw(`UPDATE "Product" SET "viewCount" = 0 WHERE id = ?`, id);
      notifyAdminUpdate("products");
      return NextResponse.json({ ok: true, message: `View count reset for product ${id}` });
    }

    // Reset all products
    await db.$executeRaw(`UPDATE "Product" SET "viewCount" = 0`);
    notifyAdminUpdate("products");
    return NextResponse.json({ ok: true, message: "All product view counts reset to 0" });
  } catch (e: any) {
    console.error("Reset view count error:", e);
    return NextResponse.json({ error: e?.message || "Failed to reset view counts" }, { status: 500 });
  }
}
