import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/lib/db";
import { runFullSeed } from "@/lib/seed-data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const maxDuration = 60;

/**
 * Setup endpoint — creates schema + seeds all data.
 * Call this once after deploying to Vercel:
 *   https://your-site.vercel.app/api/setup
 */
export async function GET() {
  try {
    // Force schema creation (safe to call, uses CREATE TABLE IF NOT EXISTS)
    await ensureSchema();

    // Check if already seeded
    const productCount = await db.product.count();

    if (productCount === 0) {
      // Run full seed (55 products, categories, FAQs, etc.)
      await runFullSeed();
      const newCount = await db.product.count();
      const catCount = await db.category.count();
      const adminCount = await db.admin.count();

      return NextResponse.json({
        success: true,
        message: "Database seeded successfully!",
        stats: {
          products: newCount,
          categories: catCount,
          admins: adminCount,
        },
      });
    } else {
      const catCount = await db.category.count();
      const adminCount = await db.admin.count();
      return NextResponse.json({
        success: true,
        message: "Database already seeded",
        stats: {
          products: productCount,
          categories: catCount,
          admins: adminCount,
        },
      });
    }
  } catch (e) {
    console.error("Setup failed:", e);
    return NextResponse.json(
      {
        success: false,
        error: (e as Error).message,
      },
      { status: 500 }
    );
  }
}
