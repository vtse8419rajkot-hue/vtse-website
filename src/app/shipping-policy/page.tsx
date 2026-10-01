"use client";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";

export default function ShippingPolicyPage() {
  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Shipping &amp; Delivery Policy</h1>
        <p className="text-sm text-slate-500 mb-4">Last updated: January 2026</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">Production Time</h2>
        <p className="text-sm text-slate-600 mb-4">Standard machines: 7-15 business days. Custom machines: 20-30 business days.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">Contact</h2>
        <p className="text-sm text-slate-600">Email: vke.vidhi@gmail.com | Phone: +91 99985 28142</p>
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
