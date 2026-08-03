import { redirect } from "next/navigation";
import { getProductById, getAllCategories } from "@/lib/data";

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

export default async function ProductIdRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) {
    redirect("/");
  }
  const slug = createSlug(product.name);
  redirect(`/product/${slug}`);
}
