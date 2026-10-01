"use client";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Terms &amp; Conditions</h1>
        <p className="text-sm text-slate-500 mb-4">Last updated: January 2026</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">1. Company Information</h2>
        <p className="text-sm text-slate-600 mb-4">Vishvakarma Techno Steel Equipments (VTSE) is a manufacturer of commercial kitchen equipment and food processing machinery based in Rajkot, Gujarat, India. ISO 9001:2015 certified.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">2. Products &amp; Services</h2>
        <p className="text-sm text-slate-600 mb-4">We manufacture and supply commercial kitchen equipment including fryers, cooking ranges, mixers, grinders, namkeen machines, and more. All products come with a 1-year warranty unless otherwise specified.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">3. Pricing</h2>
        <p className="text-sm text-slate-600 mb-4">All prices are in Indian Rupees (INR) and are subject to change without notice. GST is applicable as per government regulations. For custom quotes, please contact us.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">4. Warranty</h2>
        <p className="text-sm text-slate-600 mb-4">All VTSE machines come with a 1-year manufacturer warranty covering motor and electrical components. Warranty does not cover damage due to misuse, improper maintenance, or natural disasters.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">5. Installation</h2>
        <p className="text-sm text-slate-600 mb-4">Free installation and demo are provided across India. For remote locations, travel and accommodation charges may apply.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">6. Contact</h2>
        <p className="text-sm text-slate-600">Email: vke.vidhi@gmail.com | Phone: +91 99985 28142 | Address: Rajkot, Gujarat, India</p>
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
