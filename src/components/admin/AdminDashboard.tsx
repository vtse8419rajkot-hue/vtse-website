"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Dialog, DialogContent,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LayoutDashboard, Package, FolderTree, FileText, Layers, Share2, Award,
  Newspaper, Users, Cpu, Search, Star, ShoppingCart, Calendar, HelpCircle,
  Phone, LogOut, RefreshCw, Loader2, Plus, Trash2, Edit, Save, X, Check,
} from "lucide-react";
import { useUI } from "@/lib/store";
import { toast } from "sonner";
import AdminLoginModal from "@/components/site/AdminLoginModal";
import ImageUploader from "@/components/admin/ImageUploader";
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
      <div className="fixed inset-0 z-[100] bg-slate-100 overflow-y-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-teal-gradient text-white px-4 py-3 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <ShieldIcon />
            <div>
              <h1 className="font-bold text-lg leading-none">VTSE Admin Panel</h1>
              <p className="text-teal-100 text-[11px]">Manage your website content</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setFullScreen(false); closeAdmin(); }}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors"
            >
              Close
            </button>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/80 hover:bg-red-500 text-sm font-medium transition-colors"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto p-4">
          <Tabs value={adminTab} onValueChange={setAdminTab} className="w-full">
            <div className="overflow-x-auto no-scrollbar mb-4">
              <TabsList className="inline-flex h-auto p-1 bg-white rounded-xl shadow-sm gap-1 flex-wrap">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  return (
                    <TabsTrigger
                      key={t.id}
                      value={t.id}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium data-[state=active]:bg-teal-600 data-[state=active]:text-white rounded-lg"
                    >
                      <Icon size={14} /> {t.label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            {TABS.map((t) => (
              <TabsContent key={t.id} value={t.id} className="mt-0">
                <TabContent tab={t.id} />
              </TabsContent>
            ))}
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
  const res = await fetch(path, opts);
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

function SectionHeader({ title, onAdd, onReset, addLabel = "Add New" }: { title: string; onAdd?: () => void; onReset?: () => void; addLabel?: string }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-xl font-bold text-slate-800">{title}</h2>
      <div className="flex gap-2">
        {onReset && (
          <button onClick={onReset} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50">
            <RefreshCw size={13} /> Reset
          </button>
        )}
        {onAdd && (
          <button onClick={onAdd} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700">
            <Plus size={13} /> {addLabel}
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
  if (tab === "ai") return <SimpleCrudTab table="aiTraining" section="ai-training" fields={[{ key: "question", label: "Question", area: true }, { key: "answer", label: "Answer", area: true }, { key: "keywords", label: "Keywords" }, { key: "language", label: "Language" }]} title="AI Training Data" />;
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

  if (loading) return <Loading />;
  const products = data || [];
  const categories = cats || [];

  const save = async (p: any) => {
    try {
      await api("/api/admin/products", {
        method: p.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      });
      toast.success("Product saved");
      notifyAdminUpdate("products");
      setEditing(null);
      reload();
    } catch (e) { toast.error((e as Error).message); }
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
      <SectionHeader title={`Products (${products.length})`} onAdd={() => setEditing({ name: "", model: "", shortDesc: "", capacity: "", power: "", warranty: "1 Year", stockStatus: "In Stock", featured: false, active: true, rating: 4.5, badge: "", mainCategoryId: "", subcategoryId: "", techSpecs: [], keyFeatures: [], seoHashtags: [], images: [] })} onReset={async () => { if (confirm("Reset products to defaults?")) { await api("/api/admin/reset", { method: "POST", body: JSON.stringify({ section: "products" }) }); reload(); } }} />
      {editing && <ProductEditor product={editing} categories={categories} onSave={save} onCancel={() => setEditing(null)} />}
      <div className="grid gap-2">
        {products.slice(0, 60).map((p) => (
          <Card key={p.id} className="flex items-center gap-3 py-3">
            <div className="w-10 h-10 rounded-lg bg-teal-gradient flex items-center justify-center text-white text-[10px] font-bold shrink-0">{p.model?.slice(-3) || "P"}</div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-slate-800 truncate">{p.name}</div>
              <div className="text-xs text-slate-400">{p.model} • {p.capacity} • {p.featured ? "⭐ Featured" : "Standard"}</div>
            </div>
            <button onClick={() => setEditing(p)} className="p-2 text-slate-400 hover:text-teal-600"><Edit size={15} /></button>
            <button onClick={() => del(p.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ProductEditor({ product, categories, onSave, onCancel }: any) {
  const [p, setP] = useState<any>(product);
  const up = (k: string, v: any) => setP({ ...p, [k]: v });
  const mainCats = categories.filter((c: any) => !c.parentCategoryId);
  const subCats = categories.filter((c: any) => c.parentCategoryId === p.mainCategoryId);
  return (
    <Card className="mb-4 space-y-3 border-teal-200">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">{p.id ? "Edit Product" : "New Product"}</h3>
        <button onClick={onCancel} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Input label="Name" value={p.name} onChange={(v) => up("name", v)} />
        <Input label="Model" value={p.model} onChange={(v) => up("model", v)} />
        <Input label="Capacity" value={p.capacity} onChange={(v) => up("capacity", v)} />
        <Input label="Power" value={p.power} onChange={(v) => up("power", v)} />
        <Input label="Warranty" value={p.warranty} onChange={(v) => up("warranty", v)} />
        <Input label="Badge" value={p.badge || ""} onChange={(v) => up("badge", v)} />
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Main Category</label>
          <select value={p.mainCategoryId} onChange={(e) => up("mainCategoryId", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="">Select...</option>
            {mainCats.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Sub Category</label>
          <select value={p.subcategoryId} onChange={(e) => up("subcategoryId", e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
            <option value="">Select...</option>
            {subCats.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <Input label="Stock Status" value={p.stockStatus} onChange={(v) => up("stockStatus", v)} />
        <Input label="Rating" type="number" value={p.rating} onChange={(v) => up("rating", Number(v))} />
      </div>
      <TextArea label="Short Description" value={p.shortDesc} onChange={(v) => up("shortDesc", v)} />
      <TextArea label="Key Features (one per line)" value={(p.keyFeatures || []).join("\n")} onChange={(v) => up("keyFeatures", v.split("\n").filter(Boolean))} />
      <TextArea label="SEO Hashtags (comma separated)" value={(p.seoHashtags || []).join(", ")} onChange={(v) => up("seoHashtags", v.split(",").map((s) => s.trim()).filter(Boolean))} />
      {/* Image uploader — file (base64) + URL paste */}
      <ImageUploader
        images={Array.isArray(p.images) ? p.images : []}
        onChange={(imgs) => up("images", imgs)}
        label="Product Images"
        maxImages={8}
      />
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!p.featured} onChange={(e) => up("featured", e.target.checked)} /> Featured</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.active !== false} onChange={(e) => up("active", e.target.checked)} /> Active</label>
      </div>
      <button onClick={() => onSave(p)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"><Save size={14} /> Save Product</button>
    </Card>
  );
}

// ===== Categories Tab =====
function CategoriesTab() {
  const { data, loading, reload } = useFetch<any[]>("/api/admin/categories");
  const [editing, setEditing] = useState<any | null>(null);
  if (loading) return <Loading />;
  const cats = data || [];
  const mainCats = cats.filter((c) => !c.parentCategoryId);
  const save = async (c: any) => {
    try {
      await api("/api/admin/categories", { method: c.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
      toast.success("Category saved"); notifyAdminUpdate("categories"); setEditing(null); reload();
    } catch (e) { toast.error((e as Error).message); }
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
                {mainCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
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
            <button onClick={() => save(editing)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium"><Save size={14} /> Save</button>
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
            {cats.filter((c) => c.parentCategoryId === mc.id).map((sc) => (
              <div key={sc.id} className="flex items-center justify-between py-1.5">
                <span className="text-sm text-slate-700">↳ {sc.name}</span>
                <div className="flex gap-1">
                  <button onClick={() => setEditing(sc)} className="p-1.5 text-slate-400 hover:text-teal-600"><Edit size={13} /></button>
                  <button onClick={() => del(sc.id)} className="p-1.5 text-slate-400 hover:text-red-500"><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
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
  useEffect(() => {
    api("/api/admin/content").then(setContent).catch(() => {});
  }, []);
  const save = async () => {
    setSaving(true);
    try {
      await api("/api/admin/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(content) });
      toast.success("Content saved"); notifyAdminUpdate("content");
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  };
  return (
    <div>
      <SectionHeader title="Website Content" onReset={async () => { if (confirm("Reset content to defaults?")) { await api("/api/admin/reset", { method: "POST", body: JSON.stringify({ section: "content" }) }); api("/api/admin/content").then(setContent); } }} />
      <Card className="space-y-3">
        <p className="text-sm text-slate-500">Edit key website text. Changes appear instantly on the live site via cross-tab sync.</p>
        <Input label="Hero Heading" value={content.heroHeading || ""} onChange={(v) => setContent({ ...content, heroHeading: v })} />
        <TextArea label="Hero Description" value={content.heroDescription || ""} onChange={(v) => setContent({ ...content, heroDescription: v })} />
        <Input label="Hero Tagline" value={content.heroTagline || ""} onChange={(v) => setContent({ ...content, heroTagline: v })} />
        <Input label="Products Section Title" value={content.productsTitle || ""} onChange={(v) => setContent({ ...content, productsTitle: v })} />
        <TextArea label="Products Section Subtitle" value={content.productsSubtitle || ""} onChange={(v) => setContent({ ...content, productsSubtitle: v })} />
        <Input label="Why VTSE Title" value={content.whyTitle || ""} onChange={(v) => setContent({ ...content, whyTitle: v })} />
        <Input label="About Title" value={content.aboutTitle || ""} onChange={(v) => setContent({ ...content, aboutTitle: v })} />
        <TextArea label="About Description" value={content.aboutDesc || ""} onChange={(v) => setContent({ ...content, aboutDesc: v })} />
        <Input label="Contact Title" value={content.contactTitle || ""} onChange={(v) => setContent({ ...content, contactTitle: v })} />
        <Input label="Footer Tagline" value={content.footerTagline || ""} onChange={(v) => setContent({ ...content, footerTagline: v })} />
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
              <div className="font-medium text-sm">{r.customerName} <span className="text-xs text-slate-400">({r.companyName})</span></div>
              <div className="text-xs text-slate-500">{r.mobile} • {r.email}</div>
              <div className="text-xs text-slate-600 mt-1">{r.totalItems} items</div>
              {r.items && Array.isArray(r.items) && (
                <div className="text-xs text-slate-400 mt-1">{r.items.map((i: any) => i.name).join(", ")}</div>
              )}
            </div>
            <div className="flex flex-col gap-1 items-end">
              <select value={r.status} onChange={(e) => updateStatus(r.id, e.target.value)} className="text-xs px-2 py-1 rounded border border-slate-200">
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

function Loading() {
  return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
}
