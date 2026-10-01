"use client";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";

export default function RefundPolicyPage() {
  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Refund &amp; Cancellation Policy</h1>
        <p className="text-sm text-slate-500 mb-4">Last updated: January 2026</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">1. Order Cancellation</h2>
        <p className="text-sm text-slate-600 mb-4">Orders can be cancelled within 48 hours of placing the order with full refund. After 48 hours, a cancellation charge of 10% may apply if production has started.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">2. Refund Process</h2>
        <p className="text-sm text-slate-600 mb-4">Refunds are processed within 7-10 business days to the original payment method. For bank transfers, it may take up to 15 days.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">3. Custom Machines</h2>
        <p className="text-sm text-slate-600 mb-4">Custom-made machines are non-refundable once production begins. However, if there is a manufacturing defect, we will repair or replace the machine free of cost under warranty.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">4. Damaged Goods</h2>
        <p className="text-sm text-slate-600 mb-4">If a machine arrives damaged, please notify us within 48 hours with photos. We will arrange for repair or replacement at no additional cost.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">5. Contact</h2>
        <p className="text-sm text-slate-600">Email: vke.vidhi@gmail.com | Phone: +91 99985 28142</p>
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
