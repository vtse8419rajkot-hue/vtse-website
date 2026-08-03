import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProductSlugPage({ params }: { params: Promise<{ id: string; slug: string }> }) {
  const { id } = await params;
  // Just redirect to the actual product page (id-based)
  redirect(`/product/${id}`);
}
