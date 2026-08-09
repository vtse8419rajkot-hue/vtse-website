"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Dialog, DialogContent,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LayoutDashboard, Package, FolderTree, FileText, Layers, Share2, Award,
  Newspaper, Users, Cpu, Search, Star, ShoppingCart, Calendar, HelpCircle,
  Phone, LogOut, RefreshCw, Loader2, Plus, Trash2, Edit, Save, X, Check, Send, Eye,
} from "lucide-react";
import { useUI } from "@/lib/store";
import { toast } from "sonner";
import AdminLoginModal from "@/components/site/AdminLoginModal";
import ImageUploader from "@/components/admin/ImageUploader";
import AIAssistantTab from "@/components/admin/AIAssistantTab";
import { notifyAdminUpdate } from "@/lib/cross-tab-sync";

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: FolderTree },
  { id: "content", label: "Website Content", icon: FileText },
  { id: "custom", label: "Custom Sections", icon: Layers },
  { id: "social", label: "Social Links", icon: Share2 },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "blog", label: "Blog", icon: Newspaper },
  { id: "clients", label: "Clients", icon: Users },
  { id: "ai", label: "AI Training", icon: Cpu },
  { id: "seo", label: "SEO Manager", icon: Search },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "cart", label: "Cart Requests", icon: ShoppingCart },
  { id: "social-posts", label: "Social Posts", icon: Calendar },
  { id: "faq", label: "FAQ", icon: HelpCircle },
  { id: "footer", label: "Footer Contacts", icon: Phone },
];

export default function AdminDashboard() {
  const { adminOpen, closeAdmin, adminTab, setAdminTab } = useUI();
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [fullScreen, setFullScreen] = useState(false);

  useEffect(() => {
    if (!adminOpen) return;
    fetch("/api/admin/session")
      .then((r) => { setAuthed(r.ok); setFullScreen(r.ok); })
      .finally(() => setChecking(false));
  }, [adminOpen]);

  // Listen for auth success
  useEffect(() => {
    const onAuthed = () => {
      setAuthed(true);
      setFullScreen(true);
    };
    window.addEventListener("vtse-admin-authed", onAuthed);
    return () => window.removeEventListener("vtse-admin-authed", onAuthed);
  }, []);

  const logout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthed(false);
    setFullScreen(false);
    closeAdmin();
    toast.success("Logged out successfully");
  };

  // Show login modal when not authed
  if (adminOpen && !authed) {
    return <AdminLoginModal />;
  }

  // Full-screen dashboard
  if (adminOpen && authed && fullScreen) {
    return (
      <div className="fixed inset-0 z-[100] bg-slate-100 overflow-hidden admin-dashboard" data-lenis-prevent>
        {/* Top bar */}
        <div className="sticky top-0 z-20 bg-teal-gradient text-white px-4 py-3 flex items-center justify-between shadow-md shrink-0">
          <div className="flex items-center gap-3">
            <ShieldIcon />
            <div>
              <h1 className="font-bold text-lg leading-none">VTSE Admin Panel</h1>
              <p className="text-teal-100 text-[11px]">Manage your website content</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                toast.info("Running setup — seeding database...", { duration: 10000 });
                try {
                  const res = await fetch("/api/setup?force=true");
                  const data = await res.json();
                  if (data.success) {
                    toast.success(`✅ Setup complete! ${data.stats?.products || 0} products, ${data.stats?.categories || 0} categories, ${data.stats?.admins || 0} admin`, { duration: 5000 });
                    setTimeout(() => window.location.reload(), 2000);
                  } else {
                    toast.error(`❌ Setup failed: ${data.error || "Unknown error"}`, { duration: 10000 });
                    if (data.env) {
                      console.error("Environment check:", data.env);
                    }
                  }
                } catch (e) {
                  toast.error(`❌ Network error: ${(e as Error).message}`, { duration: 10000 });
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/90 hover:bg-amber-500 text-sm font-medium transition-colors whitespace-nowrap"
              title="Force seed database"
            >
              <RefreshCw size={14} /> Setup DB
            </button>
            <button
              onClick={() => { setFullScreen(false); closeAdmin(); }}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors whitespace-nowrap"
            >
              Close
            </button>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/80 hover:bg-red-500 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto p-4 h-[calc(100vh-60px)] overflow-y-auto">
          <Tabs value={adminTab} onValueChange={setAdminTab} className="w-full">
            <div className="overflow-x-auto no-scrollbar mb-4 sticky top-0 z-20 bg-slate-100 py-2">
              <TabsList className="inline-flex h-auto p-1.5 bg-white rounded-xl shadow-sm gap-1 flex-nowrap">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  return (
                    <TabsTrigger
                      key={t.id}
                      value={t.id}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium data-[state=active]:bg-teal-600 data-[state=active]:text-white rounded-lg whitespace-nowrap shrink-0 text-slate-600"
                    >
                      <Icon size={14} /> {t.label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            <div className="pt-2">
              {TABS.map((t) => (
                <TabsContent key={t.id} value={t.id} className="mt-0">
                  <TabContent tab={t.id} />
                </TabsContent>
              ))}
            </div>
          </Tabs>
        </div>
      </div>
    );
  }

  return null;
}

function ShieldIcon() {
  return (
    <div className="w-9 h-9 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center">
      <LayoutDashboard className="w-5 h-5 text-white" />
    </div>
  );
}

// ===== Generic helpers =====
async function api(path: string, opts?: RequestInit) {
  const res = await fetch(path, { ...opts, credentials: "same-origin" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Request failed");
  }
  return res.json();
}

function useFetch<T>(path: string, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api(path);
      setData(d);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => { reload(); }, [reload, ...deps]);
  return { data, loading, reload, setData };
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white rounded-xl border border-slate-200 p-4 shadow-sm ${className}`}>{children}</div>;
}

function SectionHeader({ title, onAdd, onReset, addLabel = "+ Add New" }: { title: string; onAdd?: () => void; onReset?: () => void; addLabel?: string }) {
  return (
    <div className="flex items-center justify-between mb-4 py-1">
      <h2 className="text-xl font-bold text-slate-800">{title}</h2>
      <div className="flex gap-2">
        {onReset && (
          <button onClick={onReset} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50">
            <RefreshCw size={14} /> Reset
          </button>
        )}
        {onAdd && (
          <button onClick={onAdd} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 shadow-sm">
            <Plus size={16} /> {addLabel}
          </button>
        )}
      </div>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string | number; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
      />
    </div>
  );
}

function TextArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 resize-none"
      />
    </div>
  );
}

// ===== Tab Content Router =====
function TabContent({ tab }: { tab: string }) {
  if (tab === "dashboard") return <DashboardTab />;
  if (tab === "products") return <ProductsTab />;
  if (tab === "categories") return <CategoriesTab />;
  if (tab === "content") return <ContentTab />;
  if (tab === "custom") return <CustomSectionsTab />;
  if (tab === "social") return <SimpleCrudTab table="socialLink" section="social" fields={[{ key: "platform", label: "Platform" }, { key: "url", label: "URL" }, { key: "icon", label: "Icon" }, { key: "color", label: "Color" }, { key: "order", label: "Order", type: "number" }]} title="Social Links" />;
  if (tab === "certificates") return <SimpleCrudTab table="certificate" section="certificates" fields={[{ key: "title", label: "Title" }, { key: "description", label: "Description", area: true }, { key: "image", label: "Certificate Image", image: true }, { key: "issuer", label: "Issuer" }, { key: "date", label: "Date" }, { key: "order", label: "Order", type: "number" }]} title="Certificates" />;
  if (tab === "blog") return <BlogTab />;
  if (tab === "clients") return <ClientsTab />;
  if (tab === "ai") return <AIAssistantTab />;
  if (tab === "seo") return <SeoTab />;
  if (tab === "reviews") return <ReviewsTab />;
  if (tab === "cart") return <CartRequestsTab />;
  if (tab === "social-posts") return <SocialPostsTab />;
  if (tab === "faq") return <SimpleCrudTab table="faq" section="faqs" fields={[{ key: "question", label: "Question", area: true }, { key: "answer", label: "Answer", area: true }, { key: "category", label: "Category" }, { key: "order", label: "Order", type: "number" }]} title="FAQs" />;
  if (tab === "footer") return <SimpleCrudTab table="footerContact" section="footer-contacts" fields={[{ key: "name", label: "Name" }, { key: "phone", label: "Phone" }, { key: "role", label: "Role" }, { key: "whatsappNumber", label: "WhatsApp Number" }, { key: "email", label: "Email" }, { key: "order", label: "Order", type: "number" }]} title="Footer Contacts" />;
  return null;
}

// ===== Dashboard Tab =====
function DashboardTab() {
  const { data, loading } = useFetch<any>("/api/admin/stats");
  if (loading || !data) return <Loading />;
  const stats = [
    { label: "Total Products", value: data.total, icon: Package, color: "bg-teal-500" },
    { label: "In Stock", value: data.inStock, icon: Check, color: "bg-green-500" },
    { label: "Featured", value: data.featured, icon: Star, color: "bg-amber-500" },
    { label: "Categories", value: data.categories, icon: FolderTree, color: "bg-purple-500" },
    { label: "Blog Posts", value: data.blogs, icon: Newspaper, color: "bg-rose-500" },
    { label: "Reviews", value: data.reviews, icon: Star, color: "bg-indigo-500" },
    { label: "Clients", value: data.clients, icon: Users, color: "bg-cyan-500" },
    { label: "Quote Requests", value: data.quotes, icon: ShoppingCart, color: "bg-orange-500" },
  ];
  return (
    <div>
      <SectionHeader title="Dashboard Overview" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl ${s.color} flex items-center justify-center`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-800">{s.value}</div>
                <div className="text-xs text-slate-500">{s.label}</div>
              </div>
            </Card>
          );
        })}
      </div>
      <Card className="mt-4">
        <h3 className="font-semibold text-slate-800 mb-2">Quick Actions</h3>
        <p className="text-sm text-slate-500">Use the tabs above to manage products, categories, content, SEO, and more. All changes sync to the live website instantly via cross-tab updates.</p>
      </Card>
    </div>
  );
}

// ===== Products Tab =====
function ProductsTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/products");
  const { data: cats } = useFetch<any[]>("/api/admin/categories");
  const [editing, setEditing] = useState<any | null>(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  if (loading) return <Loading />;
  const products = data || [];
  const categories = cats || [];
  const filtered = products.filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.model.toLowerCase().includes(search.toLowerCase()));

  const save = async (p: any) => {
    if (saving) return;
    setSaving(true);
    try {
      const { relatedIds, ...productData } = p;
      // Ensure all JSON fields are arrays before sending
      ["images", "faqs", "techSpecs", "keyFeatures", "seoHashtags", "arImages"].forEach((k) => {
        if (!productData[k]) productData[k] = [];
        if (!Array.isArray(productData[k])) productData[k] = [];
      });
      const saved = await api("/api/admin/products", {
        method: p.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productData),
      });
      if (relatedIds && relatedIds.length >= 0) {
        await api("/api/admin/related", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: saved.id || p.id, relatedIds }),
        }).catch(() => {});
      }
      // Handle blog generation result (returned when generateBlog checkbox was ticked)
      if (saved?._blog) {
        const br = saved._blog;
        if (br.ok) {
          toast.success(`✅ ${p.id ? "Machine edited" : "Product added"} & blog post auto-generated! (${br.source === "ai" ? "AI" : "template"})`, { duration: 6000 });
          notifyAdminUpdate("blogs");
        } else {
          toast.success(p.id ? "✅ Machine edited successfully!" : "✅ Product added successfully!");
          toast.warning("⚠️ Blog generation failed: " + (br.error || "unknown error"));
        }
      } else {
        toast.success(p.id ? "✅ Machine edited successfully!" : "✅ Product added successfully!");
      }
      notifyAdminUpdate("products");
      setEditing(null);
      reload();
    } catch (e) {
      const errMsg = (e as Error).message;
      if (errMsg.includes("body") || errMsg.includes("size") || errMsg.includes("large")) {
        toast.error("Images too large! Try using URL links instead of uploading files.");
      } else {
        toast.error("Save failed: " + errMsg);
      }
    } finally {
      setSaving(false); // CRITICAL: reset saving state
    }
  };

  const del = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    await api(`/api/admin/products?id=${id}`, { method: "DELETE" });
    toast.success("Product deleted");
    notifyAdminUpdate("products");
    reload();
  };

  return (
    <div>
      <SectionHeader title={`Products (${products.length})`} onAdd={() => setEditing({ name: "", model: "", shortDesc: "", fullDesc: "", capacity: "", power: "", weight: "", dimensions: "", warranty: "1 Year", stockStatus: "In Stock", featured: false, active: true, rating: 4.5, badge: "", mainCategoryId: "", subcategoryId: "", techSpecs: [], keyFeatures: [], seoHashtags: [], images: [], youtubeUrl: "", videoUrl: "", videos: [], relatedIds: [], faqs: [] })} onReset={async () => { if (confirm("Reset products to defaults?")) { await api("/api/admin/reset", { method: "POST", body: JSON.stringify({ section: "products" }) }); reload(); } }} />
      {/* Reset view counts button */}
      <div className="mb-3 flex justify-end">
        <button
          onClick={async () => {
            if (!confirm("Reset ALL product view counts to 0?\n\nThis will:\n• Set all view counts back to 0\n• Start fresh real-visitor tracking\n• Cannot be undone\n\nNote: New views use bot-filter + IP dedupe (24h window) for accurate counts.")) return;
            try {
              await api("/api/admin/products/reset-views", { method: "POST" });
              toast.success("✅ All view counts reset to 0");
              notifyAdminUpdate("products");
              reload();
            } catch (e) { toast.error("Reset failed: " + (e as Error).message); }
          }}
          className="text-xs px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-medium hover:bg-amber-100 inline-flex items-center gap-1.5"
          title="Reset all product view counts to 0"
        >
          <Eye size={12} /> Reset View Counts
        </button>
      </div>

      {/* Search bar */}
      <div className="mb-3 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search machines by name or model..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
        />
      </div>
      {editing && <ProductEditor product={editing} categories={categories} allProducts={products} onSave={save} onCancel={() => setEditing(null)} />}
      <div className="grid gap-2">
        {filtered.slice(0, 60).map((p) => {
          const imgs = Array.isArray(p.images) ? p.images : [];
          return (
          <Card key={p.id} className="flex items-center gap-3 py-3">
            <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-100">
              {imgs.length > 0 && imgs[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imgs[0]} alt={p.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-teal-gradient flex items-center justify-center text-white text-[10px] font-bold">{p.model?.slice(-3) || "P"}</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-slate-800 truncate">{p.name}</div>
              <div className="text-xs text-slate-400">{p.model} • {p.capacity} • {p.featured ? "⭐ Featured" : "Standard"} • {imgs.length} img(s)</div>
            </div>
            <button onClick={() => { setEditing(p); setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 100); }} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={15} /></button>
            <button onClick={() => del(p.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
          </Card>
          );
        })}
        {filtered.length === 0 && <p className="text-center text-slate-400 py-8 text-sm">No machines found. Try a different search.</p>}
      </div>
    </div>
  );
}

function ProductEditor({ product, categories, allProducts, onSave, onCancel }: any) {
  // Normalize all JSON fields to arrays (in case DB returns null/string)
  const normalizedProduct = {
    ...product,
    images: Array.isArray(product.images) ? product.images : [],
    faqs: Array.isArray(product.faqs) ? product.faqs : [],
    techSpecs: Array.isArray(product.techSpecs) ? product.techSpecs : [],
    keyFeatures: Array.isArray(product.keyFeatures) ? product.keyFeatures : [],
    seoHashtags: Array.isArray(product.seoHashtags) ? product.seoHashtags : [],
    relatedIds: Array.isArray(product.relatedIds) ? product.relatedIds : [],
    videos: Array.isArray(product.videos) ? product.videos : [],
  };
  const [p, setP] = useState<any>(normalizedProduct);
  const [relatedSearch, setRelatedSearch] = useState("");
  const editorRef = useRef<HTMLDivElement>(null);
  const up = (k: string, v: any) => setP({ ...p, [k]: v });
  const mainCats = categories.filter((c: any) => !c.parentCategoryId);
  // Sub-categories: direct children of main + their nested sub-sub categories (with indent)
  const directSubCats = categories.filter((c: any) => c.parentCategoryId === p.mainCategoryId);
  const subCats: { id: string; name: string; indent: boolean }[] = [];
  directSubCats.forEach((sc: any) => {
    subCats.push({ id: sc.id, name: sc.name, indent: false });
    // Add nested sub-sub categories
    const subSubs = categories.filter((c: any) => c.parentCategoryId === sc.id);
    subSubs.forEach((ssc: any) => {
      subCats.push({ id: ssc.id, name: `  ↳ ${ssc.name} (Sub)`, indent: true });
    });
  });

  // Related machines multi-select
  const relatedIds: string[] = Array.isArray(p.relatedIds) ? p.relatedIds : [];
  const filteredRelated = (allProducts || [])
    .filter((prod: any) => prod.id !== p.id)
    .filter((prod: any) => !relatedIds.includes(prod.id))
    .filter((prod: any) => !relatedSearch || prod.name.toLowerCase().includes(relatedSearch.toLowerCase()) || prod.model.toLowerCase().includes(relatedSearch.toLowerCase()))
    .slice(0, 10);
  const selectedRelated = (allProducts || []).filter((prod: any) => relatedIds.includes(prod.id));

  const toggleRelated = (id: string) => {
    if (relatedIds.includes(id)) {
      up("relatedIds", relatedIds.filter((r) => r !== id));
    } else {
      up("relatedIds", [...relatedIds, id]);
    }
  };

  return (
    <Card ref={editorRef as any} className="mb-4 space-y-4 border-teal-200">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">{p.id ? "Edit Machine" : "Add New Machine"}</h3>
        <button onClick={onCancel} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
      </div>

      {/* Basic Info */}
      <div className="grid sm:grid-cols-2 gap-3">
        <Input label="Machine Name *" value={p.name} onChange={(v) => up("name", v)} />
        <Input label="Model Number" value={p.model} onChange={(v) => up("model", v)} />
      </div>

      {/* Category Assignment */}
      <div className="p-3 rounded-xl bg-teal-50/50 border border-teal-100">
        <p className="text-xs text-teal-700 font-medium mb-2">Category Assignment</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Main Category *</label>
            <select value={p.mainCategoryId} onChange={(e) => up("mainCategoryId", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
              <option value="">Select...</option>
              {mainCats.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Sub-Category *</label>
            <select value={p.subcategoryId} onChange={(e) => up("subcategoryId", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
              <option value="">Select...</option>
              {subCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <p className="text-[10px] text-slate-400 mt-1">↳ indicates nested sub-sub category</p>
          </div>
        </div>
      </div>

      {/* Status & Labels */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Stock Status</label>
          <select value={p.stockStatus} onChange={(e) => up("stockStatus", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="In Stock">In Stock</option>
            <option value="Made to Order">Made to Order</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Badge</label>
          <select value={p.badge || ""} onChange={(e) => up("badge", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="">None</option>
            <option value="Best Seller">Best Seller</option>
            <option value="Premium">Premium</option>
            <option value="Popular">Popular</option>
            <option value="New">New</option>
            <option value="Authentic">Authentic</option>
          </select>
        </div>
      </div>

      {/* Descriptions */}
      <Input label="Short Description" value={p.shortDesc} onChange={(v) => up("shortDesc", v)} />
      <TextArea label="Full Description" value={p.fullDesc || ""} onChange={(v) => up("fullDesc", v)} rows={3} />

      {/* Product Images */}
      <ImageUploader
        images={Array.isArray(p.images) ? p.images : []}
        onChange={(imgs) => up("images", imgs)}
        label="Product Images (up to 10)"
        maxImages={10}
      />

      {/* Technical Specs (dynamic) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-slate-600">Technical Specifications</label>
          <button type="button" onClick={() => up("techSpecs", [...(p.techSpecs || []), ["", ""]])} className="text-xs px-2 py-1 rounded bg-teal-50 text-teal-700 font-medium hover:bg-teal-100"><Plus size={12} className="inline" /> Add Spec</button>
        </div>
        {(p.techSpecs || []).map((spec: any, i: number) => (
          <div key={i} className="flex gap-2 mb-2">
            <input placeholder="Label (e.g. Material)" value={spec[0] || ""} onChange={(e) => { const s = [...p.techSpecs]; s[i] = [e.target.value, spec[1]]; up("techSpecs", s); }} className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            <input placeholder="Value (e.g. SS 304)" value={spec[1] || ""} onChange={(e) => { const s = [...p.techSpecs]; s[i] = [spec[0], e.target.value]; up("techSpecs", s); }} className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            <button type="button" onClick={() => up("techSpecs", p.techSpecs.filter((_: any, j: number) => j !== i))} className="px-2 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>

      {/* Key Features (dynamic) */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-slate-600">Key Features</label>
          <button type="button" onClick={() => up("keyFeatures", [...(p.keyFeatures || []), ""])} className="text-xs px-2 py-1 rounded bg-teal-50 text-teal-700 font-medium hover:bg-teal-100"><Plus size={12} className="inline" /> Add Feature</button>
        </div>
        {(p.keyFeatures || []).map((feat: string, i: number) => (
          <div key={i} className="flex gap-2 mb-2">
            <input placeholder="e.g. Energy Saving Design" value={feat} onChange={(e) => { const f = [...p.keyFeatures]; f[i] = e.target.value; up("keyFeatures", f); }} className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            <button type="button" onClick={() => up("keyFeatures", p.keyFeatures.filter((_: any, j: number) => j !== i))} className="px-2 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>

      {/* Specifications Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Input label="Capacity" value={p.capacity || ""} onChange={(v) => up("capacity", v)} />
        <Input label="Power" value={p.power || ""} onChange={(v) => up("power", v)} />
        <Input label="Weight" value={p.weight || ""} onChange={(v) => up("weight", v)} />
        <Input label="Dimensions" value={p.dimensions || ""} onChange={(v) => up("dimensions", v)} />
        <Input label="Warranty" value={p.warranty || ""} onChange={(v) => up("warranty", v)} />
        <Input label="Rating" type="number" value={p.rating || 4.5} onChange={(v) => up("rating", Number(v))} />
      </div>

      {/* Video Section — multiple YouTube URLs + optional MP4 */}
      <div className="p-3 rounded-xl bg-purple-50/50 border border-purple-100">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-xs text-purple-700 font-medium">Machine Demo Videos [Direct Play on Website]</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Add unlimited YouTube URLs — customers can watch all videos directly on the product page. Paste full YouTube URL (watch?v=, youtu.be, shorts, embed).</p>
          </div>
          <button type="button" onClick={() => up("videos", [...(p.videos || []), ""])} className="text-xs px-2 py-1 rounded bg-purple-500 text-white font-medium hover:bg-purple-600 inline-flex items-center gap-1 shrink-0"><Plus size={12} /> Add Video</button>
        </div>
        {(p.videos || []).length === 0 && (
          <p className="text-[11px] text-slate-400 italic">No videos added yet. Click "Add Video" to paste a YouTube URL.</p>
        )}
        {(p.videos || []).map((url: string, i: number) => (
          <div key={i} className="flex gap-2 mb-2 items-center">
            <span className="text-[10px] font-mono text-slate-400 w-6 shrink-0">#{i + 1}</span>
            <input
              placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
              value={url}
              onChange={(e) => { const v = [...(p.videos || [])]; v[i] = e.target.value; up("videos", v); }}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
            <button type="button" onClick={() => up("videos", (p.videos || []).filter((_: any, j: number) => j !== i))} className="px-2 text-red-400 hover:text-red-600 shrink-0" title="Remove video"><Trash2 size={14} /></button>
          </div>
        ))}
        {/* Optional MP4 direct URL */}
        <div className="mt-3 pt-3 border-t border-purple-100">
          <Input label="Or Paste Direct Video URL (MP4/WebM) — optional" value={p.videoUrl || ""} onChange={(v) => up("videoUrl", v)} />
        </div>
      </div>

      {/* Status Checkboxes */}
      <div className="flex items-center gap-4 flex-wrap">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!p.featured} onChange={(e) => up("featured", e.target.checked)} /> Featured</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.active !== false} onChange={(e) => up("active", e.target.checked)} /> Active</label>
      </div>

      {/* Auto Blog Generation */}
      <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
        <label className="flex items-start gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={!!p.generateBlog}
            onChange={(e) => up("generateBlog", e.target.checked)}
            className="mt-0.5"
          />
          <div>
            <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
              <Newspaper size={12} /> Auto-Generate Blog Post on Save
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Tick this to automatically create a professional blog post from this machine&apos;s details
              (name, specs, features, images). The blog will be published to the /blog page immediately.
              {p.id ? " A new blog will be created each time you tick this and save." : ""}
            </p>
          </div>
        </label>
      </div>

      {/* Per-Product FAQ */}
      <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-blue-700 font-medium">Product-Specific FAQ (shown on product page)</p>
          <div className="flex gap-1">
            <button type="button" onClick={async () => {
              toast.info("🤖 Generating FAQs with AI...", { duration: 5000 });
              try {
                const res = await fetch("/api/admin/generate-faq", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ name: p.name, model: p.model, shortDesc: p.shortDesc, fullDesc: p.fullDesc, capacity: p.capacity, power: p.power, warranty: p.warranty, specs: p.techSpecs, features: p.keyFeatures }),
                });
                const data = await res.json();
                if (data.faqs && data.faqs.length > 0) {
                  up("faqs", [...(p.faqs || []), ...data.faqs]);
                  toast.success(`✅ ${data.faqs.length} FAQs generated!`);
                } else {
                  toast.error("No FAQs generated. Try adding manually.");
                }
              } catch (e) { toast.error("AI error: " + (e as Error).message); }
            }} className="text-xs px-2 py-1 rounded bg-purple-500 text-white font-medium hover:bg-purple-600 inline-flex items-center gap-1"><Cpu size={12} /> AI Generate</button>
            <button type="button" onClick={() => up("faqs", [...(p.faqs || []), { q: "", a: "" }])} className="text-xs px-2 py-1 rounded bg-blue-50 text-blue-700 font-medium hover:bg-blue-100"><Plus size={12} className="inline" /> Add</button>
          </div>
        </div>
        {(p.faqs || []).map((faq: any, i: number) => (
          <div key={i} className="space-y-2 mb-2 p-2 rounded-lg bg-white border border-blue-100">
            <input placeholder="Question (e.g. What is the capacity?)" value={faq.q || ""} onChange={(e) => { const f = [...p.faqs]; f[i] = { ...faq, q: e.target.value }; up("faqs", f); }} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            <textarea placeholder="Answer" value={faq.a || ""} onChange={(e) => { const f = [...p.faqs]; f[i] = { ...faq, a: e.target.value }; up("faqs", f); }} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm resize-none" />
            <button type="button" onClick={() => up("faqs", p.faqs.filter((_: any, j: number) => j !== i))} className="text-xs text-red-400 hover:text-red-600"><Trash2 size={12} className="inline" /> Remove</button>
          </div>
        ))}
        {(!p.faqs || p.faqs.length === 0) && <p className="text-[11px] text-slate-400">No FAQs yet. Click "AI Generate" to auto-create FAQs from product details, or "Add" for manual.</p>}
      </div>

      {/* Related Machines */}
      <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100">
        <p className="text-xs text-amber-700 font-medium mb-1">Related Machines (Optional)</p>
        <p className="text-[11px] text-slate-500 mb-2">Selected machines appear as "Related Machines" on the product page and AI recommendations. Bi-directional.</p>
        {selectedRelated.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {selectedRelated.map((r: any) => (
              <span key={r.id} className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-100 text-amber-800 text-xs">
                {r.name} — {r.model}
                <button type="button" onClick={() => toggleRelated(r.id)} className="hover:text-red-600"><X size={12} /></button>
              </span>
            ))}
          </div>
        )}
        <input
          placeholder="Search machines to add as related..."
          value={relatedSearch}
          onChange={(e) => setRelatedSearch(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm mb-2"
        />
        {relatedSearch && filteredRelated.length > 0 && (
          <div className="max-h-40 overflow-y-auto space-y-1">
            {filteredRelated.map((prod: any) => (
              <button key={prod.id} type="button" onClick={() => { toggleRelated(prod.id); setRelatedSearch(""); }} className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:bg-teal-50 text-sm">
                <span className="font-medium">{prod.name}</span> — <span className="text-slate-400 font-mono text-xs">{prod.model}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SEO Hashtags */}
      <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100">
        <p className="text-xs text-indigo-700 font-medium mb-1">SEO Hashtags (Hidden from website, for Google ranking)</p>
        <p className="text-[11px] text-slate-500 mb-2">Add hashtags for Google indexing. Not visible to customers.</p>
        <input
          placeholder="#CookingKettle #NamkeenMachine #VTSE"
          value={(p.seoHashtags || []).join(" ")}
          onChange={(e) => up("seoHashtags", e.target.value.split(/\s+/).filter(Boolean))}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
        />
      </div>

      <button onClick={() => onSave(p)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"><Save size={14} /> Save Machine</button>
    </Card>
  );
}

// ===== Categories Tab =====
function CategoriesTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/categories");
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  if (loading) return <Loading />;
  const cats = data || [];
  const mainCats = cats.filter((c) => !c.parentCategoryId);
  const save = async (c: any) => {
    if (saving) return;
    setSaving(true);
    try {
      const method = c.id ? "PUT" : "POST";
      const res = await fetch("/api/admin/categories", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(c),
        credentials: "same-origin",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Save failed (${res.status})`);
      }
      toast.success(c.id ? "Category updated!" : "Category created!");
      notifyAdminUpdate("categories");
      setEditing(null);
      reload();
    } catch (e) {
      toast.error("Save failed: " + (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const del = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    await api(`/api/admin/categories?id=${id}`, { method: "DELETE" });
    toast.success("Category deleted"); notifyAdminUpdate("categories"); reload();
  };
  return (
    <div>
      <SectionHeader title="Categories" onAdd={() => setEditing({ name: "", description: "", icon: "CookingPot", color: "teal", parentCategoryId: "" })} />
      {editing && (
        <Card className="mb-4 space-y-3 border-teal-200">
          <h3 className="font-semibold text-slate-800">{editing.id ? "Edit Category" : "New Category"}</h3>
          <Input label="Name" value={editing.name} onChange={(v) => setEditing({ ...editing, name: v })} />
          <TextArea label="Description" value={editing.description} onChange={(v) => setEditing({ ...editing, description: v })} />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Icon (Lucide name)" value={editing.icon} onChange={(v) => setEditing({ ...editing, icon: v })} />
            <Input label="Color" value={editing.color} onChange={(v) => setEditing({ ...editing, color: v })} />
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Parent Category (leave empty for main)</label>
              <select value={editing.parentCategoryId} onChange={(e) => setEditing({ ...editing, parentCategoryId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
                <option value="">— Main Category —</option>
                {mainCats.map((c) => <option key={c.id} value={c.id}>{c.name} (Main)</option>)}
                {cats.filter((c) => c.parentCategoryId).map((c) => <option key={c.id} value={c.id}>  ↳ {c.name} (Sub)</option>)}
              </select>
              <p className="text-[10px] text-slate-400 mt-1">Select a sub-category to create a nested sub-sub-category</p>
            </div>
          </div>
          {/* Category logo upload (optional) */}
          <ImageUploader
            images={editing.logoUrl ? [editing.logoUrl] : []}
            onChange={(imgs) => setEditing({ ...editing, logoUrl: imgs[0] || "" })}
            label="Category Logo (Optional)"
            maxImages={1}
          />
          <div className="flex gap-2">
            <button onClick={() => save(editing)} disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-60">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={14} />} {saving ? "Saving..." : "Save"}
            </button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
          </div>
        </Card>
      )}
      {mainCats.map((mc) => (
        <Card key={mc.id} className="mb-3">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="font-semibold text-slate-800 flex items-center gap-2">{mc.name} <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-100 text-teal-700">MAIN</span></div>
              <p className="text-xs text-slate-500 line-clamp-1">{mc.description}</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setEditing({ name: "", parentCategoryId: mc.id, icon: "Wrench", color: "teal", description: "" })} className="text-[11px] px-2 py-1 rounded bg-amber-100 text-amber-700 hover:bg-amber-200 font-medium">+ Sub</button>
              <button onClick={() => setEditing(mc)} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={14} /></button>
              <button onClick={() => del(mc.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
            </div>
          </div>
          <div className="mt-2 pl-4 border-l-2 border-teal-100 space-y-1">
            {cats.filter((c) => c.parentCategoryId === mc.id).map((sc) => {
              const subSubs = cats.filter((c) => c.parentCategoryId === sc.id);
              return (
                <div key={sc.id} className="py-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-700">↳ {sc.name}</span>
                    <div className="flex gap-1">
                      <button onClick={() => setEditing({ name: "", parentCategoryId: sc.id, icon: "Wrench", color: sc.color || "teal", description: "" })} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium">+ Sub</button>
                      <button onClick={() => setEditing(sc)} className="p-1.5 text-slate-400 hover:text-teal-600"><Edit size={13} /></button>
                      <button onClick={() => del(sc.id)} className="p-1.5 text-slate-400 hover:text-red-500"><Trash2 size={13} /></button>
                    </div>
                  </div>
                  {/* Nested sub-subcategories */}
                  {subSubs.length > 0 && (
                    <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
                      {subSubs.map((ssc) => (
                        <div key={ssc.id} className="flex items-center justify-between py-1">
                          <span className="text-xs text-slate-500">↳ {ssc.name}</span>
                          <div className="flex gap-1">
                            <button onClick={() => setEditing(ssc)} className="p-1 text-slate-400 hover:text-teal-600"><Edit size={11} /></button>
                            <button onClick={() => del(ssc.id)} className="p-1 text-slate-400 hover:text-red-500"><Trash2 size={11} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

// ===== Content Tab (Website Content) =====
function ContentTab() {
  const [saving, setSaving] = useState(false);
  const [content, setContent] = useState<any>({});
  const [section, setSection] = useState("hero");
  useEffect(() => {
    api("/api/admin/content").then(setContent).catch(() => {});
  }, []);
  const save = async () => {
    setSaving(true);
    try {
      await api("/api/admin/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(content) });
      toast.success("Content saved! Changes will appear on website."); notifyAdminUpdate("content");
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  };
  const up = (k: string, v: string) => setContent({ ...content, [k]: v });

  const sections = [
    { id: "hero", label: "Hero Section" },
    { id: "stats", label: "Hero Stats" },
    { id: "trust", label: "Trust Badges" },
    { id: "categories", label: "Categories" },
    { id: "products", label: "Products" },
    { id: "why", label: "Why VTSE" },
    { id: "specs", label: "Specs Showcase" },
    { id: "certificates", label: "Certificates" },
    { id: "about", label: "About" },
    { id: "clients", label: "Clients" },
    { id: "testimonials", label: "Testimonials" },
    { id: "ai", label: "AI CTA" },
    { id: "contact", label: "Contact" },
    { id: "blog", label: "Blog" },
    { id: "faq", label: "FAQ" },
    { id: "footer", label: "Footer" },
  ];

  const fields: Record<string, { key: string; label: string; area?: boolean }[]> = {
    hero: [
      { key: "heroTagline", label: "Tagline (small text above heading)" },
      { key: "heroHeading", label: "Main Heading" },
      { key: "heroDescription", label: "Description", area: true },
      { key: "heroCta1", label: "Button 1 Text" },
      { key: "heroCta2", label: "Button 2 Text" },
    ],
    stats: [
      { key: "stat1Value", label: "Stat 1 Value" }, { key: "stat1Label", label: "Stat 1 Label" },
      { key: "stat2Value", label: "Stat 2 Value" }, { key: "stat2Label", label: "Stat 2 Label" },
      { key: "stat3Value", label: "Stat 3 Value" }, { key: "stat3Label", label: "Stat 3 Label" },
    ],
    trust: [
      { key: "trustBadge1Value", label: "Badge 1 Value" }, { key: "trustBadge1Label", label: "Badge 1 Label" },
      { key: "trustBadge2Value", label: "Badge 2 Value" }, { key: "trustBadge2Label", label: "Badge 2 Label" },
      { key: "trustBadge3Value", label: "Badge 3 Value" }, { key: "trustBadge3Label", label: "Badge 3 Label" },
      { key: "trustBadge4Value", label: "Badge 4 Value" }, { key: "trustBadge4Label", label: "Badge 4 Label" },
    ],
    categories: [{ key: "categoriesTitle", label: "Title" }, { key: "categoriesSubtitle", label: "Subtitle", area: true }],
    products: [{ key: "productsTitle", label: "Title" }, { key: "productsSubtitle", label: "Subtitle", area: true }],
    why: [
      { key: "whyTitle", label: "Title" }, { key: "whySubtitle", label: "Subtitle", area: true },
      { key: "whyCard1Title", label: "Card 1 Title" }, { key: "whyCard1Desc", label: "Card 1 Description", area: true },
      { key: "whyCard2Title", label: "Card 2 Title" }, { key: "whyCard2Desc", label: "Card 2 Description", area: true },
      { key: "whyCard3Title", label: "Card 3 Title" }, { key: "whyCard3Desc", label: "Card 3 Description", area: true },
      { key: "whyCard4Title", label: "Card 4 Title" }, { key: "whyCard4Desc", label: "Card 4 Description", area: true },
      { key: "whyCard5Title", label: "Card 5 Title" }, { key: "whyCard5Desc", label: "Card 5 Description", area: true },
      { key: "whyCard6Title", label: "Card 6 Title" }, { key: "whyCard6Desc", label: "Card 6 Description", area: true },
    ],
    specs: [
      { key: "specsTitle", label: "Title" }, { key: "specsSubtitle", label: "Subtitle" },
      { key: "specCard1Value", label: "Card 1 Value" }, { key: "specCard1Label", label: "Card 1 Label" }, { key: "specCard1Desc", label: "Card 1 Desc", area: true },
      { key: "specCard2Value", label: "Card 2 Value" }, { key: "specCard2Label", label: "Card 2 Label" }, { key: "specCard2Desc", label: "Card 2 Desc", area: true },
      { key: "specCard3Value", label: "Card 3 Value" }, { key: "specCard3Label", label: "Card 3 Label" }, { key: "specCard3Desc", label: "Card 3 Desc", area: true },
      { key: "specCard4Value", label: "Card 4 Value" }, { key: "specCard4Label", label: "Card 4 Label" }, { key: "specCard4Desc", label: "Card 4 Desc", area: true },
    ],
    certificates: [{ key: "certificatesTitle", label: "Title" }, { key: "certificatesSubtitle", label: "Subtitle" }],
    about: [
      { key: "aboutTitle", label: "Title" }, { key: "aboutDescription", label: "Description", area: true },
      { key: "aboutStat1Value", label: "Stat 1 Value" }, { key: "aboutStat1Label", label: "Stat 1 Label" },
      { key: "aboutStat2Value", label: "Stat 2 Value" }, { key: "aboutStat2Label", label: "Stat 2 Label" },
      { key: "aboutStat3Value", label: "Stat 3 Value" }, { key: "aboutStat3Label", label: "Stat 3 Label" },
      { key: "aboutStat4Value", label: "Stat 4 Value" }, { key: "aboutStat4Label", label: "Stat 4 Label" },
    ],
    clients: [{ key: "clientsTitle", label: "Title" }, { key: "clientsSubtitle", label: "Subtitle" }],
    testimonials: [{ key: "testimonialsTitle", label: "Title" }, { key: "testimonialsSubtitle", label: "Subtitle" }],
    ai: [{ key: "aiCtaTitle", label: "Title" }, { key: "aiCtaDescription", label: "Description", area: true }],
    contact: [{ key: "contactTitle", label: "Title" }, { key: "contactSubtitle", label: "Subtitle" }],
    blog: [{ key: "blogTitle", label: "Title" }, { key: "blogSubtitle", label: "Subtitle" }],
    faq: [{ key: "faqTitle", label: "Title" }, { key: "faqSubtitle", label: "Subtitle" }],
    footer: [
      { key: "footerTagline", label: "Tagline" },
      { key: "footerDescription", label: "Description", area: true },
      { key: "footerEmail", label: "Email Address" },
      { key: "footerPhone", label: "Phone Number" },
      { key: "footerAddress", label: "Address" },
      { key: "footerHours", label: "Business Hours" },
      { key: "footerWhatsapp", label: "WhatsApp Number" },
      { key: "footerMapsUrl", label: "Google Maps URL" },
    ],
  };

  return (
    <div>
      <SectionHeader title="Website Content" onReset={async () => { if (confirm("Reset content to defaults? This will re-seed the database.")) { await fetch("/api/setup?force=true"); window.location.reload(); } }} />
      <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar">
        {sections.map((s) => (
          <button key={s.id} onClick={() => setSection(s.id)} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${section === s.id ? "bg-teal-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
            {s.label}
          </button>
        ))}
      </div>
      <Card className="space-y-3">
        <p className="text-sm text-slate-500">Edit {sections.find(s => s.id === section)?.label}. Changes appear on website after save.</p>
        {(fields[section] || []).map((f) => (
          f.area ? (
            <TextArea key={f.key} label={f.label} value={content[f.key] || ""} onChange={(v) => up(f.key, v)} />
          ) : (
            <Input key={f.key} label={f.label} value={content[f.key] || ""} onChange={(v) => up(f.key, v)} />
          )
        ))}
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-60">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={14} />} Save Content
        </button>
      </Card>
    </div>
  );
}

// ===== Custom Sections Tab =====
function CustomSectionsTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/custom-sections");
  const [editing, setEditing] = useState<any | null>(null);
  if (loading) return <Loading />;
  const items = data || [];
  const save = async (c: any) => {
    await api("/api/admin/custom-sections", { method: c.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
    toast.success("Saved"); notifyAdminUpdate("custom-sections"); setEditing(null); reload();
  };
  const del = async (id: string) => { await api(`/api/admin/custom-sections?id=${id}`, { method: "DELETE" }); reload(); };
  return (
    <div>
      <SectionHeader title="Custom Sections" onAdd={() => setEditing({ title: "", subtitle: "", content: "", image: "", imagePosition: "right", bgStyle: "light", layout: "text-image", insertAfter: "about", position: 0, active: true })} />
      {editing && (
        <Card className="mb-4 space-y-3 border-teal-200">
          <Input label="Title" value={editing.title} onChange={(v) => setEditing({ ...editing, title: v })} />
          <Input label="Subtitle" value={editing.subtitle} onChange={(v) => setEditing({ ...editing, subtitle: v })} />
          <TextArea label="Content" value={editing.content} onChange={(v) => setEditing({ ...editing, content: v })} />
          <Input label="Image URL" value={editing.image} onChange={(v) => setEditing({ ...editing, image: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Insert After (section id)" value={editing.insertAfter} onChange={(v) => setEditing({ ...editing, insertAfter: v })} />
            <Input label="Position" type="number" value={editing.position} onChange={(v) => setEditing({ ...editing, position: Number(v) })} />
          </div>
          <button onClick={() => save(editing)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"><Save size={14} /> Save</button>
          <button onClick={() => setEditing(null)} className="ml-2 px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
        </Card>
      )}
      {items.map((c) => (
        <Card key={c.id} className="mb-2 flex items-center gap-3 py-3">
          <div className="flex-1"><div className="font-medium text-sm">{c.title || "Untitled"}</div><div className="text-xs text-slate-400">After: {c.insertAfter}</div></div>
          <button onClick={() => setEditing(c)} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={15} /></button>
          <button onClick={() => del(c.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
        </Card>
      ))}
    </div>
  );
}

// ===== Blog Tab =====
function BlogTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/blog");
  const [editing, setEditing] = useState<any | null>(null);
  if (loading) return <Loading />;
  const items = data || [];
  const save = async (b: any) => {
    await api("/api/admin/blog", { method: b.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
    toast.success("Blog saved"); notifyAdminUpdate("blogs"); setEditing(null); reload();
  };
  const del = async (id: string) => { if (confirm("Delete?")) { await api(`/api/admin/blog?id=${id}`, { method: "DELETE" }); reload(); } };
  return (
    <div>
      <SectionHeader title="Blog Posts" onAdd={() => setEditing({ title: "", subtitle: "", excerpt: "", content: "", author: "VTSE Team", tags: [], featured: false, active: true, machineName: "", machineModel: "", specs: [], features: [], images: [] })} />
      {editing && (
        <Card className="mb-4 space-y-3 border-teal-200">
          <Input label="Title" value={editing.title} onChange={(v) => setEditing({ ...editing, title: v })} />
          <Input label="Subtitle" value={editing.subtitle} onChange={(v) => setEditing({ ...editing, subtitle: v })} />
          <TextArea label="Excerpt" value={editing.excerpt} onChange={(v) => setEditing({ ...editing, excerpt: v })} />
          <TextArea label="Content" value={editing.content} onChange={(v) => setEditing({ ...editing, content: v })} rows={6} />
          <Input label="Author" value={editing.author} onChange={(v) => setEditing({ ...editing, author: v })} />
          <Input label="Tags (comma separated)" value={(editing.tags || []).join(", ")} onChange={(v) => setEditing({ ...editing, tags: v.split(",").map((s: string) => s.trim()).filter(Boolean) })} />
          <ImageUploader
            images={Array.isArray(editing.images) ? editing.images : []}
            onChange={(imgs) => setEditing({ ...editing, images: imgs })}
            label="Blog Images"
            maxImages={5}
          />
          <button onClick={() => save(editing)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"><Save size={14} /> Save</button>
          <button onClick={() => setEditing(null)} className="ml-2 px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
        </Card>
      )}
      {items.map((b) => (
        <Card key={b.id} className="mb-2 flex items-center gap-3 py-3">
          <div className="flex-1"><div className="font-medium text-sm">{b.title || "Untitled"}</div><div className="text-xs text-slate-400">{b.author} • {b.tags?.length || 0} tags</div></div>
          <button onClick={() => setEditing(b)} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={15} /></button>
          <button onClick={() => del(b.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
        </Card>
      ))}
    </div>
  );
}

// ===== Clients Tab =====
function ClientsTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/clients");
  const [editing, setEditing] = useState<any | null>(null);
  if (loading) return <Loading />;
  const items = data || [];
  const save = async (c: any) => {
    await api("/api/admin/clients", { method: c.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
    toast.success("Client saved"); notifyAdminUpdate("clients"); setEditing(null); reload();
  };
  const del = async (id: string) => { if (confirm("Delete?")) { await api(`/api/admin/clients?id=${id}`, { method: "DELETE" }); reload(); } };
  return (
    <div>
      <SectionHeader title="Clients" onAdd={() => setEditing({ companyName: "", shortDesc: "", fullDesc: "", industry: "", location: "", website: "", testimonial: "", established: "", logo: "", active: true, order: 0 })} />
      {editing && (
        <Card className="mb-4 space-y-3 border-teal-200">
          <Input label="Company Name" value={editing.companyName} onChange={(v) => setEditing({ ...editing, companyName: v })} />
          <Input label="Industry" value={editing.industry} onChange={(v) => setEditing({ ...editing, industry: v })} />
          <Input label="Location" value={editing.location} onChange={(v) => setEditing({ ...editing, location: v })} />
          <TextArea label="Short Description" value={editing.shortDesc} onChange={(v) => setEditing({ ...editing, shortDesc: v })} />
          <TextArea label="Testimonial" value={editing.testimonial} onChange={(v) => setEditing({ ...editing, testimonial: v })} />
          <ImageUploader
            images={editing.logo ? [editing.logo] : []}
            onChange={(imgs) => setEditing({ ...editing, logo: imgs[0] || "" })}
            label="Company Logo (Optional)"
            maxImages={1}
          />
          <button onClick={() => save(editing)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"><Save size={14} /> Save</button>
          <button onClick={() => setEditing(null)} className="ml-2 px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
        </Card>
      )}
      {items.map((c) => (
        <Card key={c.id} className="mb-2 flex items-center gap-3 py-3">
          <div className="flex-1"><div className="font-medium text-sm">{c.companyName}</div><div className="text-xs text-slate-400">{c.industry} • {c.location}</div></div>
          <button onClick={() => setEditing(c)} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={15} /></button>
          <button onClick={() => del(c.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
        </Card>
      ))}
    </div>
  );
}

// ===== SEO Tab =====
function SeoTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/seo");
  const [editing, setEditing] = useState<any | null>(null);
  const [genLoading, setGenLoading] = useState(false);
  if (loading) return <Loading />;
  const items = data || [];
  const save = async (s: any) => {
    await api("/api/admin/seo", { method: s.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    toast.success("SEO saved"); notifyAdminUpdate("seo"); setEditing(null); reload();
  };
  const generate = async () => {
    setGenLoading(true);
    try {
      await api("/api/admin/seo-generate", { method: "POST" });
      toast.success("SEO generated with AI"); reload();
    } catch (e) { toast.error((e as Error).message); } finally { setGenLoading(false); }
  };
  return (
    <div>
      <SectionHeader title="SEO Manager" onAdd={() => setEditing({ pageKey: "", pageName: "", seoTitle: "", metaDescription: "", focusKeyword: "", canonicalUrl: "" })} />
      <Card className="mb-4">
        <div className="flex items-center gap-3">
          <button onClick={generate} disabled={genLoading} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-teal-600 to-teal-700 text-white text-sm font-medium">
            {genLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu size={14} />} Generate SEO with AI
          </button>
          <span className="text-xs text-slate-500">Auto-generate titles, descriptions & keywords for all pages</span>
        </div>
      </Card>
      {editing && (
        <Card className="mb-4 space-y-3 border-teal-200">
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Page Key" value={editing.pageKey} onChange={(v) => setEditing({ ...editing, pageKey: v })} />
            <Input label="Page Name" value={editing.pageName} onChange={(v) => setEditing({ ...editing, pageName: v })} />
          </div>
          <Input label="SEO Title" value={editing.seoTitle} onChange={(v) => setEditing({ ...editing, seoTitle: v })} />
          <TextArea label="Meta Description" value={editing.metaDescription} onChange={(v) => setEditing({ ...editing, metaDescription: v })} />
          <Input label="Focus Keyword" value={editing.focusKeyword} onChange={(v) => setEditing({ ...editing, focusKeyword: v })} />
          <Input label="Canonical URL" value={editing.canonicalUrl} onChange={(v) => setEditing({ ...editing, canonicalUrl: v })} />
          <button onClick={() => save(editing)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"><Save size={14} /> Save</button>
          <button onClick={() => setEditing(null)} className="ml-2 px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
        </Card>
      )}
      {items.map((s) => (
        <Card key={s.id} className="mb-2 flex items-center gap-3 py-3">
          <div className="flex-1"><div className="font-medium text-sm">{s.pageName}</div><div className="text-xs text-slate-400">{s.seoTitle?.slice(0, 60)}...</div></div>
          <button onClick={() => setEditing(s)} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={15} /></button>
        </Card>
      ))}
    </div>
  );
}

// ===== Reviews Tab =====
function ReviewsTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/reviews");
  if (loading) return <Loading />;
  const items = data || [];
  const approve = async (id: string, approved: boolean) => {
    await api("/api/admin/reviews", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, approved }) });
    toast.success(approved ? "Review approved" : "Review hidden"); notifyAdminUpdate("reviews"); reload();
  };
  const del = async (id: string) => { if (confirm("Delete review?")) { await api(`/api/admin/reviews?id=${id}`, { method: "DELETE" }); reload(); } };
  return (
    <div>
      <SectionHeader title={`Reviews (${items.length})`} />
      {items.map((r) => (
        <Card key={r.id} className="mb-2 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm">{r.customerName}</span>
                <span className="text-xs text-slate-400">{r.companyName}</span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">★ {r.displayRating} (orig: {r.rating})</span>
                {r.approved ? <span className="text-xs px-1.5 py-0.5 rounded bg-green-100 text-green-700">Approved</span> : <span className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">Pending</span>}
              </div>
              <p className="text-sm text-slate-600 mt-1">{r.reviewText}</p>
              <p className="text-xs text-slate-400 mt-1">{r.city}</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => approve(r.id, !r.approved)} className={`p-2 ${r.approved ? "text-slate-400" : "text-green-600"}`}><Check size={15} /></button>
              <button onClick={() => del(r.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ===== Cart Requests Tab =====
function CartRequestsTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/cart-requests");
  if (loading) return <Loading />;
  const items = data || [];
  const updateStatus = async (id: string, status: string) => {
    await api("/api/admin/cart-requests", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    toast.success("Status updated"); reload();
  };
  const del = async (id: string) => { if (confirm("Delete?")) { await api(`/api/admin/cart-requests?id=${id}`, { method: "DELETE" }); reload(); } };
  return (
    <div>
      <SectionHeader title={`Cart Requests (${items.length})`} />
      {items.length === 0 && <Card><p className="text-sm text-slate-400 text-center py-8">No cart requests yet.</p></Card>}
      {items.map((r) => (
        <Card key={r.id} className="mb-2 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="font-medium text-sm">{r.customerName || r.name}</div>
                {r.type === "cart_lead" && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-medium">CART LEAD</span>}
                {r.type === "cart_checkout" && <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-100 text-teal-700 font-medium">CHECKOUT</span>}
                {r.type === "quote_form" && <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-medium">QUOTE</span>}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">📱 {r.mobile} {r.email ? `• ✉️ ${r.email}` : ""}</div>
              {r.companyName && <div className="text-xs text-slate-400">🏢 {r.companyName}</div>}
              {r.message && <div className="text-xs text-slate-600 mt-1">💬 {r.message}</div>}
              {r.totalItems > 0 && <div className="text-xs text-slate-600 mt-1">📦 {r.totalItems} items</div>}
              {r.items && Array.isArray(r.items) && r.items.length > 0 && (
                <div className="text-xs text-slate-400 mt-1">{r.items.map((i: any) => i.name).join(", ")}</div>
              )}
            </div>
            <div className="flex flex-col gap-1 items-end">
              <a href={`tel:${r.mobile}`} className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 font-medium hover:bg-green-200 mb-1">📞 Call</a>
              <a href={`https://wa.me/91${r.mobile.replace(/\D/g, "").slice(-10)}`} target="_blank" rel="noopener noreferrer" className="text-xs px-2 py-1 rounded bg-green-500 text-white font-medium hover:bg-green-600 mb-1">💬 WhatsApp</a>
              <select value={r.status || "pending"} onChange={(e) => updateStatus(r.id, e.target.value)} className="text-xs px-2 py-1 rounded border border-slate-200">
                <option value="pending">Pending</option>
                <option value="contacted">Contacted</option>
                <option value="completed">Completed</option>
              </select>
              <button onClick={() => del(r.id)} className="p-1.5 text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ===== Social Posts Tab =====
function SocialPostsTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/social-posts");
  const [caption, setCaption] = useState("");
  const [platform, setPlatform] = useState("instagram");
  if (loading) return <Loading />;
  const items = data || [];
  const schedule = async () => {
    if (!caption.trim()) return;
    await api("/api/admin/social-posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caption, platform, scheduledAt: Date.now() }) });
    toast.success("Post scheduled"); setCaption(""); reload();
  };
  const del = async (id: string) => { await api(`/api/admin/social-posts?id=${id}`, { method: "DELETE" }); reload(); };
  return (
    <div>
      <SectionHeader title="Social Posts" />
      <Card className="mb-4 space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Platform</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="linkedin">LinkedIn</option>
            <option value="youtube">YouTube</option>
          </select>
        </div>
        <TextArea label="Caption" value={caption} onChange={setCaption} />
        <button onClick={schedule} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"><Calendar size={14} /> Schedule Post</button>
      </Card>
      {items.map((p) => (
        <Card key={p.id} className="mb-2 flex items-center gap-3 py-3">
          <div className="flex-1"><div className="text-xs font-medium uppercase text-teal-600">{p.platform}</div><div className="text-sm text-slate-600 line-clamp-2">{p.caption}</div><div className="text-xs text-slate-400 mt-1">{p.status}</div></div>
          <button onClick={() => del(p.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
        </Card>
      ))}
    </div>
  );
}

// ===== Generic Simple CRUD Tab =====
function SimpleCrudTab({ table, section, fields, title }: { table: string; section: string; fields: any[]; title: string }) {
  const { data, loading, reload } = useFetch<any[]>(`/api/admin/generic?table=${table}`);
  const [editing, setEditing] = useState<any | null>(null);
  if (loading) return <Loading />;
  const items = data || [];
  const save = async (item: any) => {
    await api("/api/admin/generic", { method: item.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ table, data: item }) });
    toast.success("Saved"); notifyAdminUpdate(section as any); setEditing(null); reload();
  };
  const del = async (id: string) => { if (confirm("Delete?")) { await api(`/api/admin/generic?table=${table}&id=${id}`, { method: "DELETE" }); reload(); } };
  const blank = () => {
    const obj: any = { active: true };
    fields.forEach((f) => { obj[f.key] = f.type === "number" ? 0 : ""; });
    return obj;
  };
  return (
    <div>
      <SectionHeader title={title} onAdd={() => setEditing(blank())} />
      {editing && (
        <Card className="mb-4 space-y-3 border-teal-200">
          {fields.map((f) => {
            if (f.image) {
              return (
                <ImageUploader
                  key={f.key}
                  images={editing[f.key] ? [editing[f.key]] : []}
                  onChange={(imgs) => setEditing({ ...editing, [f.key]: imgs[0] || "" })}
                  label={f.label}
                  maxImages={1}
                />
              );
            }
            return f.area ? (
              <TextArea key={f.key} label={f.label} value={editing[f.key] || ""} onChange={(v) => setEditing({ ...editing, [f.key]: v })} />
            ) : (
              <Input key={f.key} label={f.label} type={f.type || "text"} value={editing[f.key] || ""} onChange={(v) => setEditing({ ...editing, [f.key]: f.type === "number" ? Number(v) : v })} />
            );
          })}
          <div className="flex gap-2">
            <button onClick={() => save(editing)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"><Save size={14} /> Save</button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
          </div>
        </Card>
      )}
      {items.map((item) => (
        <Card key={item.id} className="mb-2 flex items-center gap-3 py-3">
          <div className="flex-1">
            <div className="font-medium text-sm">{item[fields[0].key] || "Untitled"}</div>
            <div className="text-xs text-slate-400">{fields.slice(1, 3).map((f) => item[f.key]).filter(Boolean).join(" • ")}</div>
          </div>
          <button onClick={() => setEditing(item)} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={15} /></button>
          <button onClick={() => del(item.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
        </Card>
      ))}
    </div>
  );
}

// ===== AI Training Tab (Live Chat) =====
function AITrainingTab() {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Namaste! 🙋 I'm your VTSE AI Assistant. Chat with me to train my responses. Ask me anything a customer would ask, and if you like my answer, click 'Save as Training' to store it. You can also view saved training data below." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastReply, setLastReply] = useState("");
  const { data: training, loading: tLoading, reload } = useFetch<any[]>("/api/admin/generic?table=aiTraining");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user" as const, content: input };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input, history: messages.slice(-10) }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
      setLastReply(data.reply);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Error connecting to AI. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const saveTraining = async (question: string, answer: string) => {
    const keywords = prompt("Enter keywords for this Q&A (comma separated):", question.split(" ").slice(0, 3).join(","));
    if (keywords === null) return;
    try {
      await api("/api/admin/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save", question, answer, keywords }),
      });
      toast.success("Training data saved!");
      reload();
    } catch (e) { toast.error((e as Error).message); }
  };

  const delTraining = async (id: string) => {
    if (!confirm("Delete this training entry?")) return;
    await api(`/api/admin/generic?table=aiTraining&id=${id}`, { method: "DELETE" });
    reload();
  };

  return (
    <div>
      <SectionHeader title="AI Training (Live Chat)" />
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Chat panel */}
        <Card className="flex flex-col h-[500px]">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
            <div className="w-8 h-8 rounded-full bg-teal-gradient flex items-center justify-center"><Cpu className="w-4 h-4 text-white" /></div>
            <div>
              <div className="font-semibold text-sm text-slate-800">Chat with AI Assistant</div>
              <div className="text-[10px] text-green-600">● Online — GLM-4 powered</div>
            </div>
          </div>
          <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 mb-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] px-3 py-2 rounded-xl text-sm ${m.role === "user" ? "bg-teal-600 text-white rounded-tr-sm" : "bg-slate-100 text-slate-700 rounded-tl-sm"}`}>
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.role === "assistant" && i === messages.length - 1 && lastReply && !loading && (
                    <button onClick={() => saveTraining(messages[i - 1]?.content || "", m.content)} className="mt-2 text-[10px] px-2 py-1 rounded bg-amber-100 text-amber-700 hover:bg-amber-200 font-medium">💾 Save as Training</button>
                  )}
                </div>
              </div>
            ))}
            {loading && <div className="flex justify-start"><div className="px-4 py-3 rounded-xl bg-slate-100"><Loader2 className="w-4 h-4 animate-spin text-slate-400" /></div></div>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message..." className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-50"><Send size={14} /></button>
          </form>
        </Card>

        {/* Saved training data */}
        <Card className="h-[500px] flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
            <h3 className="font-semibold text-sm text-slate-800">Saved Training Data ({(training || []).length})</h3>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {tLoading && <Loading />}
            {(training || []).map((t) => (
              <div key={t.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700">{t.question}</p>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{t.answer}</p>
                    {t.keywords && <p className="text-[10px] text-teal-600 mt-1">🔑 {t.keywords}</p>}
                  </div>
                  <button onClick={() => delTraining(t.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
            {(training || []).length === 0 && !tLoading && <p className="text-center text-sm text-slate-400 py-8">No training data yet. Chat with AI and save responses!</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Loading() {
  return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
}
