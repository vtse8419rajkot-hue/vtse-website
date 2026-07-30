import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { db } from "@/lib/db";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

export async function POST(req: NextRequest) {
  try {
    const { productId, relatedIds } = await req.json();
    if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });

    // Delete existing related products for this product
    await db.relatedProduct.deleteMany({ where: { OR: [{ productId }, { relatedId: productId }] } });

    // Create new bi-directional relationships
    for (const rid of (relatedIds || [])) {
      const id = "rp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await db.relatedProduct.create({ data: { id, productId, relatedId: rid } });
    }

    notifyAdminUpdate("products");
    return NextResponse.json({ ok: true, count: (relatedIds || []).length });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("productId");
  if (!productId) return NextResponse.json([]);
  const related = await db.relatedProduct.findMany({
    where: { OR: [{ productId }, { relatedId: productId }] },
  });
  const ids = new Set<string>();
  related.forEach((r) => {
    if (r.productId === productId) ids.add(r.relatedId);
    if (r.relatedId === productId) ids.add(r.productId);
  });
  return NextResponse.json(Array.from(ids));
}
