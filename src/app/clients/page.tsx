import { getClients, getSocialLinks, getFooterContacts } from "@/lib/data";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";

export const metadata = { title: "Our Valuable Clients", description: "500+ businesses trust VTSE for commercial kitchen equipment across India." };

export default async function ClientsPage() {
  const [clients, socials, footerContacts] = await Promise.all([getClients(), getSocialLinks(), getFooterContacts()]);
  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <section className="pt-28 pb-12 bg-gradient-to-br from-teal-50 to-background text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-100 text-teal-700 text-xs font-semibold uppercase mb-3">Our Clients</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">Trusted by 500+ Businesses</h1>
          <p className="text-slate-500">From 5-star hotels to snack manufacturers — businesses across India rely on VTSE.</p>
        </div>
      </section>
      <section className="py-12 flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((c) => (
            <div key={c.id} className="p-6 rounded-2xl bg-card border border-border hover:shadow-lg transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-14 h-14 rounded-xl bg-teal-gradient flex items-center justify-center text-white font-bold text-xl">{c.companyName.charAt(0)}</div>
                <div>
                  <h3 className="font-bold text-slate-900">{c.companyName}</h3>
                  <p className="text-xs text-teal-600">{c.industry}</p>
                </div>
              </div>
              <p className="text-sm text-slate-500 mb-3">{c.shortDesc}</p>
              <div className="flex items-center gap-3 text-xs text-slate-400 mb-3">
                <span>📍 {c.location}</span>
                <span>• Est. {c.established}</span>
              </div>
              {c.testimonial && (
                <p className="text-sm text-slate-600 italic border-l-2 border-teal-200 pl-3">"{c.testimonial}"</p>
              )}
            </div>
          ))}
        </div>
      </section>
      <Footer socials={socials} contacts={footerContacts} />
    </main>
  );
}
