import { getApprovedReviews, getSocialLinks, getFooterContacts } from "@/lib/data";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { Stars } from "@/components/site/helpers";
import { Quote } from "lucide-react";

export const metadata = { title: "Customer Reviews", description: "Read what our customers say about VTSE commercial kitchen equipment." };

export default async function ReviewsPage() {
  const [reviews, socials, footerContacts] = await Promise.all([getApprovedReviews(), getSocialLinks(), getFooterContacts()]);
  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <section className="pt-28 pb-12 bg-gradient-to-br from-teal-50 to-background text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-100 text-teal-700 text-xs font-semibold uppercase mb-3">Reviews</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">What Our Customers Say</h1>
          <p className="text-slate-500">{reviews.length} verified customer reviews</p>
        </div>
      </section>
      <section className="py-12 flex-1">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-6">
          {reviews.map((r) => (
            <div key={r.id} className="p-6 rounded-2xl bg-card border border-border relative">
              <Quote className="absolute top-4 right-4 w-8 h-8 text-teal-100" />
              <Stars rating={r.displayRating} size={16} />
              <p className="text-slate-600 leading-relaxed my-4">"{r.reviewText}"</p>
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <div className="w-10 h-10 rounded-full bg-teal-gradient flex items-center justify-center text-white font-bold">{r.customerName.charAt(0)}</div>
                <div>
                  <div className="font-semibold text-slate-900 text-sm">{r.customerName}</div>
                  <div className="text-xs text-slate-500">{r.companyName} • {r.city}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <Footer socials={socials} contacts={footerContacts} />
    </main>
  );
}
