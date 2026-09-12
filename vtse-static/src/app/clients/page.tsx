"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { fetchAPI } from "@/lib/api";
import { ArrowLeft, Loader2, Building2, MapPin, Calendar, Globe } from "lucide-react";

export default function ClientsPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAPI<any[]>("/api/clients").then((data) => {
      setClients(data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <main className="min-h-screen bg-[#F5F7FA]"><Navbar /><div className="pt-24 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div></main>;

  return (
    <main className="min-h-screen bg-[#F5F7FA]">
      <Navbar />
      <div className="pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-teal-700 mb-4"><ArrowLeft size={14} /> Back to Home</Link>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Our Valued Clients</h1>
        <p className="text-slate-500 mb-8">{clients.length} businesses trust VTSE equipment.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((c, i) => (
            <div key={c.id || i} onClick={() => setSelected(c)} className="p-6 rounded-2xl bg-white border border-slate-200 cursor-pointer hover:shadow-lg hover:border-teal-200 transition-all">
              <div className="flex items-start gap-3">
                <div className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  {c.logo ? <img src={c.logo} alt={c.companyName} className="w-full h-full object-contain p-1" /> : <Building2 className="w-6 h-6 text-teal-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm">{c.companyName}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{c.industry}</p>
                  {c.location && <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1"><MapPin size={10} /> {c.location}</p>}
                </div>
              </div>
              {c.shortDesc && <p className="text-xs text-slate-500 mt-3 line-clamp-2">{c.shortDesc}</p>}
              {c.testimonial && <p className="text-xs text-slate-600 mt-2 italic line-clamp-2">"{c.testimonial}"</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Client detail modal */}
      {selected && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-teal-700 to-teal-900 p-5 text-white">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center overflow-hidden">
                  {selected.logo ? <img src={selected.logo} alt={selected.companyName} className="w-full h-full object-contain p-1" /> : <Building2 className="w-7 h-7" />}
                </div>
                <div>
                  <h2 className="text-lg font-bold">{selected.companyName}</h2>
                  <p className="text-teal-100 text-xs">{selected.industry}</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              {selected.location && <div className="flex items-center gap-2 text-sm text-slate-600"><MapPin size={14} className="text-teal-600" /> {selected.location}</div>}
              {selected.established && <div className="flex items-center gap-2 text-sm text-slate-600"><Calendar size={14} className="text-teal-600" /> Established {selected.established}</div>}
              {selected.website && <div className="flex items-center gap-2 text-sm text-slate-600"><Globe size={14} className="text-teal-600" /> <a href={selected.website} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline">{selected.website}</a></div>}
              {selected.shortDesc && <p className="text-sm text-slate-600">{selected.shortDesc}</p>}
              {selected.fullDesc && <p className="text-sm text-slate-500 leading-relaxed">{selected.fullDesc}</p>}
              {selected.testimonial && (
                <div className="p-4 rounded-xl bg-teal-50 border border-teal-100">
                  <p className="text-sm text-slate-600 italic">"{selected.testimonial}"</p>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-slate-200">
              <button onClick={() => setSelected(null)} className="w-full py-2 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200">Close</button>
            </div>
          </div>
        </div>
      )}
      <Footer socials={[]} contacts={[]} content={{}} />
    </main>
  );
}
