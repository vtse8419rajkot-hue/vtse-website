"use client";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-4xl mx-auto px-4 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">Privacy Policy</h1>
        <p className="text-sm text-slate-500 mb-4">Last updated: January 2026</p>
        <p className="mb-4">Vishvakarma Techno Steel Equipments ("VTSE") respects your privacy. This policy explains how we collect, use, and protect your personal information.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">Information We Collect</h2>
        <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
          <li>Name, email, phone number (when you request a quote)</li>
          <li>Company name, GST number, city (for business inquiries)</li>
          <li>IP address, browser type (for analytics via Google Analytics)</li>
        </ul>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">How We Use Information</h2>
        <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
          <li>To respond to your quote requests and inquiries</li>
          <li>To send product updates and newsletters (only if subscribed)</li>
          <li>To improve our website and services</li>
        </ul>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">Data Security</h2>
        <p className="text-sm text-slate-600 mb-4">Your data is stored securely on Cloudflare D1 with encryption. We do not sell or share your data with third parties.</p>
        <h2 className="text-lg font-bold text-slate-800 mt-6 mb-2">Contact</h2>
        <p className="text-sm text-slate-600">Email: vke.vidhi@gmail.com | Phone: +91 99985 28142</p>
      </div>
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
