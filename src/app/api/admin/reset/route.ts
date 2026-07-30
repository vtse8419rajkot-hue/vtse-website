import { NextRequest, NextResponse } from "next/server";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";
import { exec } from "child_process";
import { promisify } from "util";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  const { section } = await req.json();
  if (!section) return NextResponse.json({ error: "section required" }, { status: 400 });

  // Re-run the seed script to reset everything (simplest reliable reset)
  try {
    await execAsync("bun run scripts/seed.ts", { cwd: process.cwd() });
    notifyAdminUpdate("products");
    notifyAdminUpdate("categories");
    notifyAdminUpdate("content");
    notifyAdminUpdate("certificates");
    notifyAdminUpdate("blogs");
    notifyAdminUpdate("clients");
    notifyAdminUpdate("reviews");
    notifyAdminUpdate("faqs");
    notifyAdminUpdate("footer-contacts");
    return NextResponse.json({ ok: true, message: "Database reset to defaults" });
  } catch (e) {
    return NextResponse.json({ error: "Reset failed: " + (e as Error).message }, { status: 500 });
  }
}
