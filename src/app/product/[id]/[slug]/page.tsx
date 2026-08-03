import { redirect } from "next/navigation";
import { getProductById } from "@/lib/data";

export const dynamic = "force-dynamic";

function createSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
    .slice(0, 80);
}

// This route handles OLD URLs like /product/[id]/[slug]
// It redirects to NEW URL /product/[slug] (slug only)
export default async function ProductIdSlugRedirect({ params }: { params: Promise<{ id: string; slug: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) {
    redirect("/");
  }
  const slug = createSlug(product.name);
  redirect(`/product/${slug}`);
}
