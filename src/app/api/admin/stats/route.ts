import { NextResponse } from "next/server";

import { getDashboardStats } from "@/lib/data";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const stats = await getDashboardStats();
  return NextResponse.json(stats);
}
