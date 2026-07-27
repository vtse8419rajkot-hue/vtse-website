"use client";

import { ShoppingCart, MessageCircle } from "lucide-react";
import { useCart } from "@/lib/store";
import { VTSE } from "@/lib/constants";
import { toast } from "sonner";

export default function ProductDetailClient({ product, whatsappMsg }: { product: any; whatsappMsg: string }) {
  const addItem = useCart((s) => s.addItem);

  const onAdd = () => {
    addItem({
      id: product.id,
      name: product.name,
      model: product.model,
      capacity: product.capacity,
    });
    toast.success(`${product.name} added to cart`);
  };

  const onWhatsApp = () => {
    window.open(`${VTSE.whatsapp}?text=${encodeURIComponent(whatsappMsg)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <button
        onClick={onAdd}
        className="flex-1 inline-flex items-center justify-center gap-2 bg-teal-600 text-white font-semibold px-6 py-3.5 rounded-xl hover:bg-teal-700 transition-colors"
      >
        <ShoppingCart size={18} /> Add to Cart
      </button>
      <button
        onClick={onWhatsApp}
        className="flex-1 inline-flex items-center justify-center gap-2 bg-green-600 text-white font-semibold px-6 py-3.5 rounded-xl hover:bg-green-700 transition-colors"
      >
        <MessageCircle size={18} /> Get Quote on WhatsApp
      </button>
    </>
  );
}
