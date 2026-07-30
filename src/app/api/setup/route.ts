import { NextResponse } from "next/server";
import { db, ensureSchema } from "@/lib/db";
import { runFullSeed } from "@/lib/seed-data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const maxDuration = 60;

/**
 * Setup endpoint — creates schema + seeds all data.
 * Call: https://your-site.vercel.app/api/setup
 * Force re-seed: https://your-site.vercel.app/api/setup?force=true
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "true";

  try {
    // Check Turso configuration (only required in production)
    const tursoUrl = process.env.TURSO_DATABASE_URL;
    const tursoToken = process.env.TURSO_AUTH_TOKEN;
    const isVercel = process.env.VERCEL || process.env.NODE_ENV === "production";

    if (isVercel && (!tursoUrl || !tursoToken)) {
      return NextResponse.json({
        success: false,
        error: "TURSO_DATABASE_URL and TURSO_AUTH_TOKEN environment variables are not set on Vercel. Please add them in Vercel dashboard → Settings → Environment Variables.",
        env: {
          TURSO_DATABASE_URL: tursoUrl ? "set" : "NOT SET",
          TURSO_AUTH_TOKEN: tursoToken ? "set" : "NOT SET",
          ADMIN_JWT_SECRET: process.env.ADMIN_JWT_SECRET ? "set" : "NOT SET",
          NODE_ENV: process.env.NODE_ENV || "not set",
        },
      }, { status: 500 });
    }

    // Step 1: Create schema (tables)
    await ensureSchema();

    // Step 2: Check if already seeded
    const productCount = await db.product.count();

    if (productCount === 0 || force) {
      // If force, delete all existing data using raw SQL (bypasses FK constraints)
      if (force) {
        const tables = [
          "RelatedProduct", "CartRequest", "QuoteRequest", "SocialPost",
          "Product", "Category", "Faq", "Certificate", "Client", "Review",
          "SocialLink", "FooterContact", "AITraining", "SeoSetting",
          "CustomSection", "SiteContent", "Redirect", "Blog", "Admin"
        ];
        for (const table of tables) {
          try { await db.$executeRaw(`DELETE FROM "${table}"`); } catch (e) {
            console.error(`Failed to delete from ${table}:`, e);
          }
        }
      }
      // Step 3: Run full seed
      let seedErrors: string[] = [];
      try {
        seedErrors = await runFullSeed();
      } catch (seedErr) {
        console.error("Seed failed:", seedErr);
        return NextResponse.json({
          success: false,
          error: "Seed failed: " + (seedErr as Error).message,
        }, { status: 500 });
      }

      // Step 4: Verify
      const newCount = await db.product.count();
      const catCount = await db.category.count();
      const adminCount = await db.admin.count();

      return NextResponse.json({
        success: true,
        message: force ? "Database re-seeded successfully!" : "Database seeded successfully!",
        stats: {
          products: newCount,
          categories: catCount,
          admins: adminCount,
        },
        errors: seedErrors.length > 0 ? seedErrors : undefined,
      });
    } else {
      const catCount = await db.category.count();
      const adminCount = await db.admin.count();
      return NextResponse.json({
        success: true,
        message: "Database already seeded. Use ?force=true to re-seed.",
        stats: {
          products: productCount,
          categories: catCount,
          admins: adminCount,
        },
      });
    }
  } catch (e) {
    console.error("Setup failed:", e);
    return NextResponse.json({
      success: false,
      error: (e as Error).message,
      stack: process.env.NODE_ENV === "development" ? (e as Error).stack?.slice(0, 500) : undefined,
    }, { status: 500 });
  }
}
