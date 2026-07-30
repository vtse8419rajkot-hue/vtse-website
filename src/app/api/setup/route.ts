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
      // If force, delete all existing data first — ORDER MATTERS (child tables first)
      if (force) {
        // Disable foreign keys during bulk delete (SQLite/Turso)
        try { await db.$executeRaw("PRAGMA foreign_keys = OFF"); } catch {}

        // Delete child tables that reference others FIRST
        try { await db.relatedProduct.deleteMany({}); } catch {} // references Product
        try { await db.cartRequest.deleteMany({}); } catch {}
        try { await db.quoteRequest.deleteMany({}); } catch {}
        try { await db.socialPost.deleteMany({}); } catch {}
        // Then delete products (references Category)
        try { await db.product.deleteMany({}); } catch {}
        // Then delete categories
        try { await db.category.deleteMany({}); } catch {}
        // Then delete standalone tables
        try { await db.faq.deleteMany({}); } catch {}
        try { await db.certificate.deleteMany({}); } catch {}
        try { await db.client.deleteMany({}); } catch {}
        try { await db.review.deleteMany({}); } catch {}
        try { await db.socialLink.deleteMany({}); } catch {}
        try { await db.footerContact.deleteMany({}); } catch {}
        try { await db.aiTraining.deleteMany({}); } catch {}
        try { await db.seoSetting.deleteMany({}); } catch {}
        try { await db.customSection.deleteMany({}); } catch {}
        try { await db.siteContent.deleteMany({}); } catch {}
        try { await db.redirect.deleteMany({}); } catch {}
        // Delete admin LAST
        try { await db.admin.deleteMany({}); } catch {}
      }
      // Step 3: Run full seed
      await runFullSeed();

      // Re-enable foreign keys
      try { await db.$executeRaw("PRAGMA foreign_keys = ON"); } catch {}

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
