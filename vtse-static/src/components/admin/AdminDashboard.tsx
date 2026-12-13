"use client";

/* ───────────────────────────────────────────────────────────────
 * VTSE Admin Dashboard
 * ───────────────────────────────────────────────────────────────
 * 11 tabs: Dashboard, Products, Categories, Content, Certificates,
 *          Blog, Clients, Reviews, FAQ, Footer Contacts, Social Links
 *
 * All API calls go through adminFetch / adminPost / adminPut / adminDelete
 * (Bearer token from localStorage "vtse_admin_token").
 *
 * Theme: deep teal (#0F2B23 + #0d6b6b) with gold (#E6A23C) accents.
 * ─────────────────────────────────────────────────────────────── */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Package, FolderTree, FileText, Award, Newspaper,
  Users, Star, HelpCircle, Phone, Share2, LogOut, Plus, Trash2, Edit, Save, X, Loader2, RefreshCw, Check, Shield, Sparkles, Search, Cpu, Calendar, ClipboardPaste, Mail, Copy, Image as ImageIcon, Images, RotateCcw, Upload, Download, Eye, QrCode, Home
} from "lucide-react";
import {
  adminFetch, adminPost, adminPut, adminDelete,
} from "@/lib/admin-api";
import ImageUploader from "./ImageUploader";
import QRCodeTab from "./QRCodeTab";
import HomepageProductsTab from "./HomepageProductsTab";
import QRPostersTab from "./QRPostersTab";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

type TabId =
  | "dashboard" | "products" | "qr" | "homepage" | "posters" | "categories" | "content" | "images" | "gallery"
  | "certificates" | "blog" | "clients" | "reviews"
  | "faq" | "footer" | "social" | "totp" | "subscribers" | "quotes";

interface Category {
  id?: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  parentCategoryId?: string | null;
  [k: string]: any;
}

interface TechSpec { label: string; value: string; }

interface Product {
  id?: string;
  name?: string;
  model?: string;
  shortDesc?: string;
  fullDesc?: string;
  mainCategoryId?: string;
  subcategoryId?: string;
  subSubCategoryId?: string;
  additionalCategories?: string[];
  images?: string[];
  youtubeUrl?: string;
  videoUrl?: string;
  techSpecs?: TechSpec[];
  keyFeatures?: string[];
  capacity?: string;
  power?: string;
  weight?: string;
  dimensions?: string;
  warranty?: string;
  rating?: number;
  stockStatus?: string;
  badge?: string;
  seoHashtags?: string[];
  featured?: boolean;
  active?: boolean;
  generateBlog?: boolean;
  relatedIds?: string[];
  [k: string]: any;
}

interface ToastFn {
  (msg: string, type?: "success" | "error"): void;
}

// ═══════════════════════════════════════════════════════════════
// Constants
// ═══════════════════════════════════════════════════════════════

const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "qr", label: "QR Codes", icon: QrCode },
  { id: "homepage", label: "Homepage Products", icon: Home },
  { id: "posters", label: "Posters", icon: ImageIcon },
  { id: "categories", label: "Categories", icon: FolderTree },
  { id: "content", label: "Content", icon: FileText },
  { id: "images", label: "Images", icon: ImageIcon },
  { id: "gallery", label: "Gallery", icon: Images },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "blog", label: "Blog", icon: Newspaper },
  { id: "clients", label: "Clients", icon: Users },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "faq", label: "FAQ", icon: HelpCircle },
  { id: "footer", label: "Footer Contacts", icon: Phone },
  { id: "totp", label: "TOTP Setup", icon: Cpu },
  { id: "social", label: "Social Links", icon: Share2 },
  { id: "subscribers", label: "Subscribers", icon: Mail },
  { id: "quotes", label: "Quotes", icon: FileText },
];

const STOCK_STATUS = ["In Stock", "Made to Order", "Out of Stock"];
const BADGES = ["None", "Best Seller", "Premium", "New", "Heavy Duty", "Upcoming"];

// ═══════════════════════════════════════════════════════════════
// Shared UI primitives
// ═══════════════════════════════════════════════════════════════

function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin text-[#0d6b6b]" />
      {label ? <p className="mt-3 text-sm">{label}</p> : null}
    </div>
  );
}

function ErrorState({ msg, onRetry }: { msg: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-500">
      <p className="text-sm mb-3">{msg}</p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d6b6b] text-white text-xs font-medium hover:bg-[#0F2B23]"
        >
          <RefreshCw size={12} /> Retry
        </button>
      ) : null}
    </div>
  );
}

function Field({
  label, children, full, hint,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
  hint?: string;
}) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      {children}
      {hint ? <p className="text-[10px] text-slate-400 mt-1">{hint}</p> : null}
    </div>
  );
}

const inputCls =
  "w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 " +
  "focus:outline-none focus:ring-2 focus:ring-[#0d6b6b]/30 focus:border-[#0d6b6b] " +
  "placeholder:text-slate-400 transition-colors bg-white";

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`${inputCls} resize-y ${props.className || ""}`}
    />
  );
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`${inputCls} appearance-none ${props.className || ""}`}
    />
  );
}

// ═══════════════════════════════════════════════════════════════
// Tiny toast system
// ═══════════════════════════════════════════════════════════════

function useToast() {
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const toast = useCallback((text: string, type: "success" | "error" = "success") => {
    setMsg({ text, type });
    window.setTimeout(() => setMsg(null), 3200);
  }, []);
  const node = msg ? (
    <div
      className={`fixed top-20 right-4 z-[200] px-4 py-3 rounded-xl shadow-2xl text-sm font-medium text-white animate-fade-up ${
        msg.type === "success" ? "bg-[#0d6b6b]" : "bg-red-500"
      }`}
      role="status"
    >
      {msg.text}
    </div>
  ) : null;
  return { toast, node };
}

// ═══════════════════════════════════════════════════════════════
// Dashboard tab — stats overview
// ═══════════════════════════════════════════════════════════════

function DashboardTab({ toast }: { toast: ToastFn }) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch("/api/admin/stats")
      .then(data => {
        if (cancelled) return;
        setStats(data);
        setError(null);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e.message || "Failed to load stats");
        toast("Failed to load stats", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [reloadKey, toast]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey(k => k + 1);
  }, []);

  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorState msg={error} onRetry={reload} />;

  const cards: { label: string; value: number; icon: any; color: string }[] = [
    { label: "Products",   value: stats?.products   ?? 0, icon: Package,     color: "#0d6b6b" },
    { label: "Categories",  value: stats?.categories ?? 0, icon: FolderTree,  color: "#0F2B23" },
    { label: "Blogs",       value: stats?.blogs      ?? 0, icon: Newspaper,   color: "#E6A23C" },
    { label: "Reviews",     value: stats?.reviews    ?? 0, icon: Star,        color: "#F9A825" },
    { label: "Clients",     value: stats?.clients     ?? 0, icon: Users,       color: "#0d6b6b" },
    { label: "Quotes",      value: stats?.quotes      ?? 0, icon: FileText,    color: "#0F2B23" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23]">Dashboard</h2>
          <p className="text-sm text-slate-500">Overview of your website content.</p>
        </div>
        <button
          onClick={reload}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((c, i) => (
          <div key={i} className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shadow-md"
                style={{ background: c.color }}
              >
                <c.icon className="w-5 h-5 text-white" />
              </div>
              <span className="text-3xl font-bold text-slate-800 tabular-nums">
                {c.value}
              </span>
            </div>
            <p className="text-sm font-medium text-slate-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 glass-card rounded-2xl p-6">
        <h3 className="font-bold text-[#0F2B23] mb-2 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#E6A23C]" /> Quick Tips
        </h3>
        <ul className="text-sm text-slate-600 space-y-1.5 list-disc pl-5">
          <li>Use <strong>Products</strong> tab to add/edit your commercial kitchen equipment.</li>
          <li><strong>Categories</strong> tab manages the main & sub-category structure.</li>
          <li><strong>Reviews</strong> tab lets you approve or hide customer reviews.</li>
          <li><strong>Content</strong> tab edits all hero / section / SEO text on the homepage.</li>
        </ul>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Products tab — list + editor
// ═══════════════════════════════════════════════════════════════

function ProductsTab({ toast }: { toast: ToastFn }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminFetch<Product[]>("/api/admin/products"),
      adminFetch<Category[]>("/api/admin/categories"),
    ])
      .then(([p, c]) => {
        if (cancelled) return;
        setProducts(Array.isArray(p) ? p : []);
        setCategories(Array.isArray(c) ? c : []);
        setError(null);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e.message || "Failed to load");
        toast("Failed to load products", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [reloadKey, toast]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey(k => k + 1);
  }, []);

  const catName = useCallback(
    (id?: string) => categories.find(c => c.id === id)?.name || "—",
    [categories],
  );

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this product? This cannot be undone.")) return;
    try {
      await adminDelete(`/api/admin/products?id=${encodeURIComponent(id)}`);
      toast("Product deleted");
      reload();
    } catch (e: any) {
      toast(e.message || "Delete failed", "error");
    }
  };

  if (editing) {
    return (
      <ProductEditor
        product={editing}
        categories={categories}
        products={products}
        onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); reload(); }}
        toast={toast}
      />
    );
  }

  if (loading) return <Spinner label="Loading products..." />;
  if (error) return <ErrorState msg={error} onRetry={reload} />;

  const filtered = products.filter(p => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (p.name || "").toLowerCase().includes(q) ||
      (p.model || "").toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23]">
            Products <span className="text-slate-400 text-base">({products.length})</span>
          </h2>
          <p className="text-sm text-slate-500">Commercial kitchen & food-processing machines.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 w-44"
            />
          </div>
          <button
            onClick={() => setEditing({} as Product)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#E6A23C] to-[#F9A825] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow whitespace-nowrap"
          >
            <Plus size={14} /> Add New Product
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="max-h-[70vh] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr>
                <th className="text-left p-3 font-semibold text-slate-600">Name</th>
                <th className="text-left p-3 font-semibold text-slate-600">Model</th>
                <th className="text-left p-3 font-semibold text-slate-600">Category</th>
                <th className="text-center p-3 font-semibold text-slate-600">Featured</th>
                <th className="text-center p-3 font-semibold text-slate-600">Status</th>
                <th className="text-right p-3 font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="p-3 font-medium text-slate-800 max-w-xs truncate">{p.name || "—"}</td>
                  <td className="p-3 text-slate-600">{p.model || "—"}</td>
                  <td className="p-3 text-slate-600">{catName(p.mainCategoryId)}</td>
                  <td className="p-3 text-center">
                    {p.featured
                      ? <Check className="inline w-4 h-4 text-[#0d6b6b]" />
                      : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      p.active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
                    }`}>
                      {p.active ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button
                      onClick={async () => {
                        // Fetch FULL product details (fullDesc, techSpecs, keyFeatures, faqs, seoHashtags, relatedIds).
                        // The admin list endpoint only returns lightweight fields to stay under Cloudflare Worker's
                        // response size limit. If we pass the list item directly, empty fields overwrite existing
                        // data on save → fullDesc/techSpecs/keyFeatures get DELETED!
                        try {
                          const full = await adminFetch<Product>(`/api/products/${p.id}`);
                          setEditing(full);
                        } catch (e: any) {
                          // Fallback to list item if full fetch fails
                          setEditing(p);
                          toast("Could not load full product details — some fields may be empty", "error");
                        }
                      }}
                      className="p-2 rounded-lg text-[#0d6b6b] hover:bg-[#0d6b6b]/10"
                      aria-label="Edit"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id!)}
                      className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                      aria-label="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No products found. Click &quot;Add New Product&quot; to create one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────────────────────
// Product editor — full screen drawer with ALL fields
// ───────────────────────────────────────────────────────────────

// Custom URL Slug field — lets admin set a custom link name for each product.
// Fetches the current custom slug from KV (via _worker.js API), lets the admin
// edit it, and saves it back. If empty, the product uses the auto-generated slug
// (from the product name). The slug is stored in Cloudflare KV, not the product API.
function ProductSlugField({ productId, productName, toast }: { productId?: string; productName: string; toast: ToastFn }) {
  const [customSlug, setCustomSlug] = useState<string>("");
  const [autoSlug, setAutoSlug] = useState<string>("");
  const [savedSlug, setSavedSlug] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Auto-generate slug preview from product name (for display only)
  useEffect(() => {
    const s = productName.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").trim().slice(0, 80);
    setAutoSlug(s);
  }, [productName]);

  // Fetch custom slug from KV (only if product is saved — has an ID)
  useEffect(() => {
    if (!productId) {
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    const token = typeof window !== "undefined" ? localStorage.getItem("vtse_admin_token") : null;
    fetch(`/api/admin/slug/${productId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (mounted && data) { setCustomSlug(data.slug || ""); setSavedSlug(data.slug || ""); } })
      .catch(() => {})
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [productId]);

  const handleSave = async () => {
    if (!productId) {
      toast("Save the product first, then set a custom slug", "error");
      return;
    }
    setSaving(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("vtse_admin_token") : null;
      const resp = await fetch(`/api/admin/slug/${productId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ slug: customSlug.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok || data.error) throw new Error(data.error || "Failed to save slug");
      setSavedSlug(data.slug); // show clickable link after save
      toast(`Custom URL saved! Wait 5-10 seconds, then test: /product/${data.slug}`, "success");
    } catch (e: any) {
      toast(e.message || "Failed to save slug", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!productId) return;
    if (!confirm("Remove custom slug? The URL will revert to the auto-generated name.")) return;
    setSaving(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("vtse_admin_token") : null;
      const resp = await fetch(`/api/admin/slug/${productId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await resp.json();
      if (!resp.ok || data.error) throw new Error(data.error || "Failed to reset slug");
      setCustomSlug("");
      setSavedSlug("");
      toast("Custom slug removed. Using auto-generated URL.", "success");
    } catch (e: any) {
      toast(e.message || "Failed to reset slug", "error");
    } finally {
      setSaving(false);
    }
  };

  const previewSlug = customSlug.trim() || autoSlug;

  return (
    <div className="flex flex-col gap-1">
      <label className="block text-xs font-semibold text-slate-600 mb-1">Custom URL Slug (link name)</label>
      <div className="flex gap-1.5">
        <Input
          value={customSlug}
          onChange={(e) => setCustomSlug(e.target.value)}
          placeholder={autoSlug || "auto-generated-from-name"}
          disabled={loading || saving || !productId}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={loading || saving || !productId}
          className="px-3 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap"
          title={productId ? "Save custom slug" : "Save product first"}
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
        </button>
        {customSlug && (
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="px-2 py-2 rounded-lg border border-slate-300 text-slate-600 text-xs hover:bg-slate-50 disabled:opacity-50"
            title="Reset to auto-generated slug"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-0.5">
        {productId ? (
          <>
            <span className="text-[10px] text-slate-400">
              Link: <code className="bg-slate-50 px-1 rounded text-teal-700">/product/{previewSlug}</code>
            </span>
            {savedSlug && (
              <a
                href={`/product/${savedSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-teal-600 hover:text-teal-800 underline font-medium"
              >
                Test URL ↗
              </a>
            )}
          </>
        ) : (
          <span className="text-[10px] text-amber-600">Save product first to set custom URL</span>
        )}
      </div>
    </div>
  );
}

function ProductEditor({
  product, categories, products, onClose, onSaved, toast,
}: {
  product: Product;
  categories: Category[];
  products: Product[];
  onClose: () => void;
  onSaved: () => void;
  toast: ToastFn;
}) {
  const isNew = !product.id;
  // Split the saved `videos` array back into youtubeUrl2..youtubeUrl10 fields
  // for the form (they're recombined into `videos` on save).
  const savedVideos: string[] = Array.isArray(product.videos) ? product.videos : [];
  const [form, setForm] = useState<Product>({
    id: product.id,  // CRITICAL: must be in form state so PUT payload includes it
    name: product.name ?? "",
    model: product.model ?? "",
    shortDesc: product.shortDesc ?? "",
    fullDesc: product.fullDesc ?? "",
    mainCategoryId: product.mainCategoryId ?? "",
    subcategoryId: product.subcategoryId ?? "",
    subSubCategoryId: product.subSubCategoryId ?? "",
    additionalCategories: product.additionalCategories ?? [],
    capacity: product.capacity ?? "",
    power: product.power ?? "",
    weight: product.weight ?? "",
    dimensions: product.dimensions ?? "",
    warranty: product.warranty ?? "",
    rating: product.rating ?? 4.5,
    stockStatus: product.stockStatus ?? "In Stock",
    badge: product.badge ?? "None",
    seoHashtags: product.seoHashtags ?? [],
    featured: product.featured ?? false,
    active: product.active ?? true,
    generateBlog: product.generateBlog ?? false,
    relatedIds: product.relatedIds ?? [],
    // Normalize techSpecs: old products use [label, value] arrays, admin form
    // uses {label, value} objects. Convert arrays → objects for editing.
    techSpecs: (product.techSpecs || []).map((s: any) =>
      Array.isArray(s) ? { label: s[0] ?? "", value: s[1] ?? "" } : s
    ),
    keyFeatures: product.keyFeatures ?? [],
    faqs: product.faqs ?? [],
    images: product.images ?? [],
    youtubeUrl: product.youtubeUrl ?? "",
    videoUrl: product.videoUrl ?? "",
    // Restore youtubeUrl2..10 from the saved `videos` array
    youtubeUrl2: savedVideos[0] ?? "",
    youtubeUrl3: savedVideos[1] ?? "",
    youtubeUrl4: savedVideos[2] ?? "",
    youtubeUrl5: savedVideos[3] ?? "",
    youtubeUrl6: savedVideos[4] ?? "",
    youtubeUrl7: savedVideos[5] ?? "",
    youtubeUrl8: savedVideos[6] ?? "",
    youtubeUrl9: savedVideos[7] ?? "",
    youtubeUrl10: savedVideos[8] ?? "",
  });
  const [hashtagInput, setHashtagInput] = useState("");
  const [imagesInput, setImagesInput] = useState((form.images || []).join(", "));
  const [saving, setSaving] = useState(false);
  const [relatedSearch, setRelatedSearch] = useState("");
  // Bulk paste state for Tech Specs & Key Features
  const [showBulkSpecs, setShowBulkSpecs] = useState(false);
  const [bulkSpecsText, setBulkSpecsText] = useState("");
  const [showBulkFeatures, setShowBulkFeatures] = useState(false);
  const [bulkFeaturesText, setBulkFeaturesText] = useState("");

  const mainCats = useMemo(() => categories.filter(c => !c.parentCategoryId), [categories]);
  const subCats = useMemo(
    () => form.mainCategoryId
      ? categories.filter(c => c.parentCategoryId === form.mainCategoryId)
      : categories.filter(c => c.parentCategoryId),
    [categories, form.mainCategoryId],
  );

  const set = <K extends keyof Product>(k: K, v: Product[K]) =>
    setForm(prev => ({ ...prev, [k]: v }));

  // SEO hashtags (auto-add #)
  const addHashtag = () => {
    // Split by spaces or commas, handle multiple tags at once
    const tags = hashtagInput.trim().split(/[\s,]+/).filter(Boolean).map(t => t.replace(/^#/, ""));
    if (tags.length === 0) return;
    const existing = form.seoHashtags || [];
    const newTags = tags.filter(t => !existing.includes(t));
    set("seoHashtags", [...existing, ...newTags]);
    setHashtagInput("");
  };
  const removeHashtag = (t: string) =>
    set("seoHashtags", (form.seoHashtags || []).filter(h => h !== t));

  // Tech specs (label/value pairs)
  const addSpec = () => set("techSpecs", [...(form.techSpecs || []), { label: "", value: "" }]);
  const updateSpec = (i: number, k: "label" | "value", v: string) =>
    set("techSpecs", (form.techSpecs || []).map((s, idx) => idx === i ? { ...s, [k]: v } : s));
  const removeSpec = (i: number) =>
    set("techSpecs", (form.techSpecs || []).filter((_, idx) => idx !== i));

  // Key features (text list)
  const addFeature = () => set("keyFeatures", [...(form.keyFeatures || []), ""]);
  const updateFeature = (i: number, v: string) =>
    set("keyFeatures", (form.keyFeatures || []).map((f, idx) => idx === i ? v : f));
  const removeFeature = (i: number) =>
    set("keyFeatures", (form.keyFeatures || []).filter((_, idx) => idx !== i));

  const toggleAdditional = (id: string) => {
    const arr = form.additionalCategories || [];
    set("additionalCategories", arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id]);
  };

  // Bulk paste: parse multi-line text into {label, value} spec objects.
  // Splits on `:`, `–`, `—`, `-`, or tab. Merges with existing, skips
  // duplicate labels (case-insensitive).
  const applyBulkSpecs = () => {
    const lines = (bulkSpecsText || "").split(/\r?\n/);
    const existing: TechSpec[] = (form.techSpecs || []).filter((s) => s && s.label);
    const existingLabels = new Set(existing.map((s) => s.label.toLowerCase()));
    const added: TechSpec[] = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      // Split on first occurrence of separator only (so values can contain
      // dashes etc).
      const m = line.match(/^(.+?)\s*[:\u2013\u2014\-\t]\s*(.+)$/);
      if (!m) continue;
      const label = m[1].trim();
      const value = m[2].trim();
      if (!label || !value) continue;
      if (existingLabels.has(label.toLowerCase())) continue;
      existingLabels.add(label.toLowerCase());
      added.push({ label, value });
    }
    if (added.length === 0) {
      toast("No new specs parsed — check format", "error");
      return;
    }
    set("techSpecs", [...existing, ...added]);
    setBulkSpecsText("");
    setShowBulkSpecs(false);
    toast(`${added.length} spec${added.length === 1 ? "" : "s"} added`);
  };

  // Bulk paste: one feature per line. Merges with existing, skips
  // duplicates (case-insensitive).
  const applyBulkFeatures = () => {
    const lines = (bulkFeaturesText || "").split(/\r?\n/);
    const existing: string[] = (form.keyFeatures || []).filter(
      (f) => typeof f === "string" && f.trim(),
    );
    const existingLower = new Set(existing.map((f) => f.toLowerCase()));
    const added: string[] = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (existingLower.has(line.toLowerCase())) continue;
      existingLower.add(line.toLowerCase());
      added.push(line);
    }
    if (added.length === 0) {
      toast("No new features parsed — check input", "error");
      return;
    }
    set("keyFeatures", [...existing, ...added]);
    setBulkFeaturesText("");
    setShowBulkFeatures(false);
    toast(`${added.length} feature${added.length === 1 ? "" : "s"} added`);
  };

  const handleSave = async () => {
    if (!form.name?.trim()) { toast("Name is required", "error"); return; }
    setSaving(true);
    // Strip youtubeUrl2..10 (frontend-only fields) and convert them into a
    // single `videos` JSON array (D1 only has `youtubeUrl` + `videos` columns).
    // Keep `generateBlog` in the payload so the backend can auto-generate a blog.
    const { youtubeUrl2, youtubeUrl3, youtubeUrl4, youtubeUrl5,
            youtubeUrl6, youtubeUrl7, youtubeUrl8, youtubeUrl9, youtubeUrl10,
            ...formData } = form;
    const extraYouTube = [
      youtubeUrl2, youtubeUrl3, youtubeUrl4, youtubeUrl5,
      youtubeUrl6, youtubeUrl7, youtubeUrl8, youtubeUrl9, youtubeUrl10,
    ].filter((u): u is string => typeof u === "string" && u.trim());
    const payload: Product = {
      ...formData,
      images: formData.images || [],
      videos: extraYouTube,
      generateBlog: !!form.generateBlog,
    };
    try {
      let result: any;
      if (isNew) {
        result = await adminPost<any>("/api/admin/products", payload);
        toast(result?._blogGenerated ? "Product created + blog generated!" : "Product created");
      } else {
        result = await adminPut<any>("/api/admin/products", payload);
        toast(result?._blogGenerated ? "Product updated + blog generated!" : "Product updated");
      }
      onSaved();
    } catch (e: any) {
      toast(e.message || "Save failed", "error");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex items-stretch justify-end">
      <div className="w-full max-w-3xl bg-[#F5F7FA] h-full overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-20 bg-teal-gradient text-white px-6 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-lg leading-none">
                {isNew ? "New Product" : "Edit Product"}
              </h2>
              <p className="text-teal-100 text-xs mt-1 truncate max-w-[60vw]">
                {form.model || form.name || "Draft product"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/15"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 p-6 space-y-6">
          {/* Basic Info */}
          <section>
            <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide mb-3">Basic Info</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Name"><Input value={form.name || ""} onChange={e => set("name", e.target.value)} placeholder="Product name" /></Field>
              <Field label="Model"><Input value={form.model || ""} onChange={e => set("model", e.target.value)} placeholder="VTSE-XX-001" /></Field>
              {/* Custom URL Slug — lets admin set a custom link name for the product.
                  Stored in KV (not the API). The _worker.js checks custom slugs first. */}
              <ProductSlugField productId={form.id} productName={form.name || ""} toast={toast} />
              <Field label="Short Description" full><Textarea rows={2} value={form.shortDesc || ""} onChange={e => set("shortDesc", e.target.value)} /></Field>
              <Field label="Full Description" full><Textarea rows={5} value={form.fullDesc || ""} onChange={e => set("fullDesc", e.target.value)} /></Field>
            </div>
          </section>

          {/* Categories */}
          <section>
            <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide mb-3">Categories</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
              <Field label="Main Category">
                <Select value={form.mainCategoryId || ""} onChange={e => set("mainCategoryId", e.target.value)}>
                  <option value="">— Select —</option>
                  {mainCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Subcategory">
                <Select value={form.subcategoryId || ""} onChange={e => set("subcategoryId", e.target.value)}>
                  <option value="">— Select —</option>
                  {subCats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Sub-Sub Category" hint="Optional 3rd level">
                <Select value={form.subSubCategoryId || ""} onChange={e => set("subSubCategoryId", e.target.value)}>
                  <option value="">— None —</option>
                  {(form.subcategoryId
                    ? categories.filter(c => c.parentCategoryId === form.subcategoryId)
                    : []
                  ).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Additional Categories" hint="Multi-select — tick all that apply">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5 mt-1 p-3 rounded-lg border border-slate-200 bg-white max-h-48 overflow-y-auto">
                {categories.length === 0 ? (
                  <p className="col-span-full text-xs text-slate-400 text-center py-4">No categories yet.</p>
                ) : categories.map(c => (
                  <label key={c.id} className="flex items-center gap-2 p-1.5 rounded-md hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(form.additionalCategories || []).includes(c.id || "")}
                      onChange={() => toggleAdditional(c.id || "")}
                      className="accent-[#0d6b6b] w-4 h-4"
                    />
                    <span className="text-xs text-slate-700 truncate">{c.name}</span>
                  </label>
                ))}
              </div>
            </Field>
          </section>

          {/* Specifications */}
          <section>
            <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide mb-3">Specifications</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <Field label="Capacity"><Input value={form.capacity || ""} onChange={e => set("capacity", e.target.value)} placeholder="e.g. 100 L" /></Field>
              <Field label="Power"><Input value={form.power || ""} onChange={e => set("power", e.target.value)} placeholder="e.g. 2 HP" /></Field>
              <Field label="Weight"><Input value={form.weight || ""} onChange={e => set("weight", e.target.value)} placeholder="e.g. 120 kg" /></Field>
              <Field label="Dimensions"><Input value={form.dimensions || ""} onChange={e => set("dimensions", e.target.value)} placeholder="e.g. 800×600×1200 mm" /></Field>
              <Field label="Warranty"><Input value={form.warranty || ""} onChange={e => set("warranty", e.target.value)} placeholder="e.g. 1 Year" /></Field>
              <Field label="Rating"><Input type="number" step="0.1" min="0" max="5" value={form.rating ?? 4.5} onChange={e => set("rating", Number(e.target.value))} /></Field>
              <Field label="Stock Status">
                <Select value={form.stockStatus || "In Stock"} onChange={e => set("stockStatus", e.target.value)}>
                  {STOCK_STATUS.map(s => <option key={s} value={s}>{s}</option>)}
                </Select>
              </Field>
              <Field label="Badge">
                <Select value={form.badge || "None"} onChange={e => set("badge", e.target.value)}>
                  {BADGES.map(b => <option key={b} value={b}>{b}</option>)}
                </Select>
              </Field>
            </div>
          </section>

          {/* SEO Hashtags */}
          <section>
            <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide mb-3">SEO Hashtags</h3>
            <div className="flex gap-2">
              <Input
                value={hashtagInput}
                onChange={e => setHashtagInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addHashtag(); } }}
                placeholder="Type a tag and press Enter (auto-adds #)"
              />
              <button
                onClick={addHashtag}
                className="px-4 rounded-lg bg-[#0d6b6b] text-white text-sm font-medium hover:bg-[#0F2B23]"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {(form.seoHashtags || []).length === 0 ? (
                <p className="text-xs text-slate-400">No hashtags yet.</p>
              ) : (form.seoHashtags || []).map(t => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0d6b6b]/10 text-[#0d6b6b] text-xs font-medium"
                >
                  #{t}
                  <button onClick={() => removeHashtag(t)} aria-label="Remove">
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          </section>

          {/* Tech Specs */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide">Tech Specs</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkSpecs(s => !s)}
                  className="text-xs inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 font-medium"
                >
                  <ClipboardPaste size={12} /> Bulk Paste
                </button>
                <button
                  onClick={addSpec}
                  className="text-xs inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0d6b6b]/10 text-[#0d6b6b] hover:bg-[#0d6b6b]/20 font-medium"
                >
                  <Plus size={12} /> Add Spec
                </button>
              </div>
            </div>
            {showBulkSpecs && (
              <div className="mb-3 p-3 rounded-xl border border-amber-200 bg-amber-50/50">
                <p className="text-[11px] text-amber-800 mb-1.5">
                  Paste specs below — one per line. Format: <code className="bg-amber-100 px-1 rounded">Label: Value</code> (or <code className="bg-amber-100 px-1 rounded">Label - Value</code>). Duplicates skipped.
                </p>
                <Textarea
                  rows={6}
                  value={bulkSpecsText}
                  onChange={e => setBulkSpecsText(e.target.value)}
                  placeholder={"Motor: 2 HP\nPower - 220V\nTank Capacity\t100 L\nMaterial: SS 304"}
                  className="font-mono text-xs"
                />
                <div className="flex justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => { setShowBulkSpecs(false); setBulkSpecsText(""); }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={applyBulkSpecs}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Plus size={12} /> Add All Specs
                  </button>
                </div>
              </div>
            )}
            <div className="space-y-2">
              {(form.techSpecs || []).length === 0 ? (
                <p className="text-xs text-slate-400">No specs yet.</p>
              ) : (form.techSpecs || []).map((s, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input placeholder="Label (e.g. Motor)" value={s.label} onChange={e => updateSpec(i, "label", e.target.value)} />
                  <Input placeholder="Value (e.g. 2 HP)" value={s.value} onChange={e => updateSpec(i, "value", e.target.value)} />
                  <button
                    onClick={() => removeSpec(i)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg shrink-0"
                    aria-label="Remove spec"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Key Features */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide">Key Features</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkFeatures(s => !s)}
                  className="text-xs inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-700 hover:bg-amber-200 font-medium"
                >
                  <ClipboardPaste size={12} /> Bulk Paste
                </button>
                <button
                  onClick={addFeature}
                  className="text-xs inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0d6b6b]/10 text-[#0d6b6b] hover:bg-[#0d6b6b]/20 font-medium"
                >
                  <Plus size={12} /> Add Feature
                </button>
              </div>
            </div>
            {showBulkFeatures && (
              <div className="mb-3 p-3 rounded-xl border border-amber-200 bg-amber-50/50">
                <p className="text-[11px] text-amber-800 mb-1.5">
                  Paste features below — one per line. Duplicates skipped (case-insensitive).
                </p>
                <Textarea
                  rows={6}
                  value={bulkFeaturesText}
                  onChange={e => setBulkFeaturesText(e.target.value)}
                  placeholder={"Stainless steel body\nOverheat protection\nEnergy efficient motor"}
                  className="font-mono text-xs"
                />
                <div className="flex justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => { setShowBulkFeatures(false); setBulkFeaturesText(""); }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={applyBulkFeatures}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Plus size={12} /> Add All Features
                  </button>
                </div>
              </div>
            )}
            <div className="space-y-2">
              {(form.keyFeatures || []).length === 0 ? (
                <p className="text-xs text-slate-400">No features yet.</p>
              ) : (form.keyFeatures || []).map((f, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input value={f} onChange={e => updateFeature(i, e.target.value)} placeholder="Feature description" />
                  <button
                    onClick={() => removeFeature(i)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg shrink-0"
                    aria-label="Remove feature"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Media */}
          <section>
            <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide mb-3">Media</h3>
            <ImageUploader
              images={Array.isArray(form.images) ? form.images : []}
              onChange={(imgs) => setForm({...form, images: imgs})}
              label="Product Images (Upload from device or paste URL)"
              maxImages={15}
            />
            {/* Gallery Picker — pick images from existing products instead of uploading from device */}
            <GalleryPicker
              currentImages={Array.isArray(form.images) ? form.images : []}
              onPick={(imgUrl) => {
                const imgs = Array.isArray(form.images) ? [...form.images] : [];
                if (!imgs.includes(imgUrl)) {
                  imgs.push(imgUrl);
                  setForm({ ...form, images: imgs });
                  toast("Image added from gallery!", "success");
                } else {
                  toast("This image is already added", "error");
                }
              }}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
              <Field label="YouTube URL (Video 1)"><Input value={form.youtubeUrl || ""} onChange={e => set("youtubeUrl", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="Video URL (MP4)"><Input value={form.videoUrl || ""} onChange={e => set("videoUrl", e.target.value)} placeholder="https://.../demo.mp4" /></Field>
              <Field label="YouTube URL (Video 2)" hint="Optional"><Input value={form.youtubeUrl2 || ""} onChange={e => set("youtubeUrl2", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 3)" hint="Optional"><Input value={form.youtubeUrl3 || ""} onChange={e => set("youtubeUrl3", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 4)" hint="Optional"><Input value={form.youtubeUrl4 || ""} onChange={e => set("youtubeUrl4", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 5)" hint="Optional"><Input value={form.youtubeUrl5 || ""} onChange={e => set("youtubeUrl5", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 6)" hint="Optional"><Input value={form.youtubeUrl6 || ""} onChange={e => set("youtubeUrl6", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 7)" hint="Optional"><Input value={form.youtubeUrl7 || ""} onChange={e => set("youtubeUrl7", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 8)" hint="Optional"><Input value={form.youtubeUrl8 || ""} onChange={e => set("youtubeUrl8", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 9)" hint="Optional"><Input value={form.youtubeUrl9 || ""} onChange={e => set("youtubeUrl9", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              <Field label="YouTube URL (Video 10)" hint="Optional"><Input value={form.youtubeUrl10 || ""} onChange={e => set("youtubeUrl10", e.target.value)} placeholder="https://youtube.com/watch?v=..." /></Field>
              {/* Auto FAQ Generate */}
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <button
                  type="button"
                  onClick={async () => {
                    if (!form.name) { alert("Enter product name first"); return; }
                    const faqs = [
                      { q: `What is the capacity of ${form.name}?`, a: `The capacity of ${form.name} is ${form.capacity || "as per specification"}.` },
                      { q: `What power supply does it require?`, a: `This machine requires ${form.power || "standard"} power supply.` },
                      { q: `What is the warranty period?`, a: `The warranty period is ${form.warranty || "1 Year"}.` },
                      { q: `What material is used in construction?`, a: `All VTSE machines are built with SS 304 food-grade stainless steel for durability and hygiene.` },
                      { q: `Do you provide free installation?`, a: `Yes, we provide free installation and demo across India.` },
                      { q: `Is this machine suitable for commercial use?`, a: `Yes, this machine is designed for commercial/industrial use in restaurants, hotels, factories, and catering businesses.` },
                      { q: `How can I get a price quote?`, a: `Please contact us at +91 99985 28142 or WhatsApp for a detailed quotation.` },
                      { q: `Do you offer customization?`, a: `Yes, we can customize capacity, power source, and dimensions based on your requirements.` },
                    ];
                    setForm({ ...form, faqs });
                    alert("8 FAQs generated automatically!");
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  <Sparkles size={14} /> Auto Generate FAQs
                </button>
                <p className="text-[10px] text-slate-500 mt-1">Generates 8 standard FAQs based on product info</p>
              </div>
            </div>
          </section>

          {/* Related Machines */}
          <section>
            <h3 className="text-xs font-bold text-[#0F2B23] uppercase tracking-wide mb-3">Related Machines</h3>
            {/* Selected related */}
            {(form.relatedIds || []).length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {(form.relatedIds || []).map(rid => {
                  const rp = products.find(p => p.id === rid);
                  if (!rp) return null;
                  return (
                    <div key={rid} className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-teal-50 border border-teal-200 text-xs">
                      <span className="font-medium text-teal-700">{rp.name}</span>
                      <button type="button" onClick={() => set("relatedIds", (form.relatedIds || []).filter(id => id !== rid))} className="text-red-500 hover:text-red-700"><X size={12} /></button>
                    </div>
                  );
                })}
              </div>
            )}
            {/* Search + add */}
            <div className="flex gap-2">
              <Input
                value={relatedSearch}
                onChange={e => setRelatedSearch(e.target.value)}
                placeholder="Search machines by name or model..."
                className="flex-1"
              />
            </div>
            {/* Search results */}
            {relatedSearch && (
              <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                {products
                  .filter(p => p.id !== form.id)
                  .filter(p => !((form.relatedIds || []).includes(p.id)))
                  .filter(p => !relatedSearch || (p.name && p.name.toLowerCase().includes(relatedSearch.toLowerCase())) || (p.model && p.model.toLowerCase().includes(relatedSearch.toLowerCase())))
                  .slice(0, 10)
                  .map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { set("relatedIds", [...(form.relatedIds || []), p.id]); setRelatedSearch(""); }}
                      className="w-full flex items-center justify-between px-3 py-2 hover:bg-teal-50 border-b border-slate-100 text-left"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-700">{p.name}</div>
                        <div className="text-[10px] text-slate-400">{p.model}</div>
                      </div>
                      <Plus size={14} className="text-teal-600" />
                    </button>
                  ))}
              </div>
            )}
          </section>

          {/* Toggles */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={!!form.featured}
                onChange={e => set("featured", e.target.checked)}
                className="accent-[#0d6b6b] w-4 h-4"
              />
              <div>
                <p className="font-medium text-sm text-slate-800">Featured</p>
                <p className="text-xs text-slate-500">Show on homepage</p>
              </div>
            </label>
            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={!!form.active}
                onChange={e => set("active", e.target.checked)}
                className="accent-[#0d6b6b] w-4 h-4"
              />
              <div>
                <p className="font-medium text-sm text-slate-800">Active</p>
                <p className="text-xs text-slate-500">Visible on site</p>
              </div>
            </label>
            {/* Purple "Generate Blog Post" section */}
            <label className="flex items-center gap-3 p-3 rounded-xl border border-purple-200 bg-purple-50 cursor-pointer hover:bg-purple-100">
              <input
                type="checkbox"
                checked={!!form.generateBlog}
                onChange={e => set("generateBlog", e.target.checked)}
                className="accent-purple-600 w-4 h-4"
              />
              <div>
                <p className="font-medium text-sm text-purple-900 flex items-center gap-1">
                  <Sparkles size={12} /> Generate Blog Post
                </p>
                <p className="text-xs text-purple-700">Auto-create blog on save</p>
              </div>
            </label>
          </section>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 z-20 bg-white border-t border-slate-200 px-6 py-3 flex items-center justify-end gap-2 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60 shadow-md hover:shadow-lg transition-shadow"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {isNew ? "Create Product" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Categories tab — list + add/edit drawer
// ═══════════════════════════════════════════════════════════════

/**
 * Hierarchical category row used in the CategoriesTab tree view.
 * level 0 = main (teal), level 1 = sub (slate), level 2 = sub-sub (amber).
 */
function CategoryRow({
  category,
  level,
  onEdit,
  onDelete,
  children,
}: {
  category: Category;
  level: 0 | 1 | 2;
  onEdit: () => void;
  onDelete: () => void;
  children?: React.ReactNode;
}) {
  const indent = level === 0 ? "" : level === 1 ? "ml-4 sm:ml-6" : "ml-8 sm:ml-12";
  const bg =
    level === 0
      ? "bg-teal-50 border-teal-200"
      : level === 1
      ? "bg-slate-50 border-slate-200"
      : "bg-amber-50 border-amber-200";
  const badge =
    level === 0
      ? { text: "MAIN", cls: "bg-teal-600 text-white" }
      : level === 1
      ? { text: "SUB", cls: "bg-slate-600 text-white" }
      : { text: "SUB-SUB", cls: "bg-amber-500 text-white" };
  return (
    <div className={indent}>
      <div className={`rounded-xl border ${bg} p-3 flex items-center justify-between gap-2`}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {category.color ? (
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ background: category.color }}
            />
          ) : null}
          <span className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${badge.cls}`}>
            {badge.text}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-800 truncate text-sm">{category.name}</h3>
            {category.description ? (
              <p className="text-[11px] text-slate-500 line-clamp-1">{category.description}</p>
            ) : null}
          </div>
          {category.icon ? (
            <span className="text-[10px] text-slate-400 hidden sm:inline">• {category.icon}</span>
          ) : null}
        </div>
        <div className="flex gap-1 shrink-0">
          <button
            onClick={onEdit}
            className="p-1.5 rounded-lg text-[#0d6b6b] hover:bg-[#0d6b6b]/10"
            aria-label="Edit"
          >
            <Edit size={13} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
            aria-label="Delete"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      {children ? <div className="mt-2 space-y-2">{children}</div> : null}
    </div>
  );
}

function CategoriesTab({ toast }: { toast: ToastFn }) {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<Category[]>("/api/admin/categories")
      .then(data => {
        if (cancelled) return;
        setItems(Array.isArray(data) ? data : []);
        setError(null);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e.message || "Failed to load");
        toast("Failed to load categories", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [reloadKey, toast]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey(k => k + 1);
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this category?")) return;
    try {
      await adminDelete(`/api/admin/categories?id=${encodeURIComponent(id)}`);
      toast("Category deleted");
      reload();
    } catch (e: any) { toast(e.message || "Delete failed", "error"); }
  };

  if (loading) return <Spinner label="Loading categories..." />;
  if (error) return <ErrorState msg={error} onRetry={reload} />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23]">
            Categories <span className="text-slate-400 text-base">({items.length})</span>
          </h2>
          <p className="text-sm text-slate-500">Main, sub and sub-sub categories for products.</p>
        </div>
        <button
          onClick={() => setEditing({} as Category)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#E6A23C] to-[#F9A825] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow"
        >
          <Plus size={14} /> Add Category
        </button>
      </div>

      {/* 3-level tree view: main → sub → sub-sub */}
      {(() => {
        const getChildren = (parentId?: string | null) =>
          items.filter(c => (c.parentCategoryId || null) === (parentId || null));
        const mainCats = getChildren(null);
        if (items.length === 0) {
          return (
            <p className="text-center py-12 text-slate-400">
              No categories yet. Click &quot;Add Category&quot; to create one.
            </p>
          );
        }
        return (
          <div className="space-y-2">
            {mainCats.map(mc => {
              const subs = getChildren(mc.id);
              return (
                <CategoryRow
                  key={mc.id}
                  category={mc}
                  level={0}
                  onEdit={() => setEditing(mc)}
                  onDelete={() => handleDelete(mc.id || "")}
                >
                  {subs.map(sc => {
                    const subsubs = getChildren(sc.id);
                    return (
                      <CategoryRow
                        key={sc.id}
                        category={sc}
                        level={1}
                        onEdit={() => setEditing(sc)}
                        onDelete={() => handleDelete(sc.id || "")}
                      >
                        {subsubs.map(ssc => (
                          <CategoryRow
                            key={ssc.id}
                            category={ssc}
                            level={2}
                            onEdit={() => setEditing(ssc)}
                            onDelete={() => handleDelete(ssc.id || "")}
                          />
                        ))}
                      </CategoryRow>
                    );
                  })}
                </CategoryRow>
              );
            })}
            {/* Orphaned categories (parent missing) — show flat at the end */}
            {items
              .filter(c => c.parentCategoryId && !items.some(p => p.id === c.parentCategoryId))
              .map(orphan => (
                <CategoryRow
                  key={orphan.id}
                  category={orphan}
                  level={0}
                  onEdit={() => setEditing(orphan)}
                  onDelete={() => handleDelete(orphan.id || "")}
                />
              ))}
          </div>
        );
      })()}

      {editing ? (
        <CategoryEditor
          category={editing}
          categories={items}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
          toast={toast}
        />
      ) : null}
    </div>
  );
}

function CategoryEditor({
  category, categories, onClose, onSaved, toast,
}: {
  category: Category;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
  toast: ToastFn;
}) {
  const isNew = !category.id;
  const [form, setForm] = useState<Category>({
    id: category.id,  // CRITICAL: must be in form state so PUT payload includes the ID
    name: category.name ?? "",
    description: category.description ?? "",
    icon: category.icon ?? "",
    color: category.color ?? "",
    parentCategoryId: category.parentCategoryId ?? "",
  });
  const [saving, setSaving] = useState(false);

  const set = (k: keyof Category, v: any) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    if (!form.name?.trim()) { toast("Name is required", "error"); return; }
    setSaving(true);
    try {
      const payload = { ...form, parentCategoryId: form.parentCategoryId || null };
      if (isNew) {
        await adminPost("/api/admin/categories", payload);
        toast("Category created");
      } else {
        await adminPut("/api/admin/categories", payload);
        toast("Category updated");
      }
      onSaved();
    } catch (e: any) {
      toast(e.message || "Save failed", "error");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex items-stretch justify-end">
      <div className="w-full max-w-lg bg-[#F5F7FA] h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 z-20 bg-teal-gradient text-white px-6 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <FolderTree className="w-5 h-5" />
            <h2 className="font-bold text-lg">{isNew ? "New Category" : "Edit Category"}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/15" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 p-6 space-y-4">
          <Field label="Name"><Input value={form.name || ""} onChange={e => set("name", e.target.value)} placeholder="Category name" /></Field>
          <Field label="Description" full><Textarea rows={3} value={form.description || ""} onChange={e => set("description", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Icon" hint="Lucide icon name (e.g. Utensils)">
              <Input value={form.icon || ""} onChange={e => set("icon", e.target.value)} placeholder="Utensils" />
            </Field>
            <Field label="Color" hint="Hex color (e.g. #0d6b6b)">
              <div className="flex gap-2">
                <input
                  type="color"
                  value={form.color || "#0d6b6b"}
                  onChange={e => set("color", e.target.value)}
                  className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                />
                <Input value={form.color || ""} onChange={e => set("color", e.target.value)} placeholder="#0d6b6b" />
              </div>
            </Field>
          </div>
          <Field label="Parent Category" hint="Leave blank for top-level. Select a main category for sub-level, or a sub for sub-sub-level.">
            <Select value={form.parentCategoryId || ""} onChange={e => set("parentCategoryId", e.target.value)}>
              <option value="">— None (top-level main category) —</option>
              {(() => {
                const mainCats = categories.filter(c => !c.parentCategoryId && c.id !== form.id);
                const opts: { id: string; label: string }[] = [];
                mainCats.forEach(mc => {
                  opts.push({ id: mc.id, label: mc.name });
                  const subs = categories.filter(c => c.parentCategoryId === mc.id && c.id !== form.id);
                  subs.forEach(sc => {
                    opts.push({ id: sc.id, label: `  ↳ ${sc.name}` });
                    const subsubs = categories.filter(c => c.parentCategoryId === sc.id && c.id !== form.id);
                    subsubs.forEach(ssc => {
                      opts.push({ id: ssc.id, label: `    ↳ ${ssc.name}` });
                    });
                  });
                });
                return opts.map(o => <option key={o.id} value={o.id}>{o.label}</option>);
              })()}
            </Select>
          </Field>
        </div>

        <div className="sticky bottom-0 z-20 bg-white border-t border-slate-200 px-6 py-3 flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium">Cancel</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60 shadow-md hover:shadow-lg transition-shadow"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {isNew ? "Create" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Content tab — edit SiteContent row
// ═══════════════════════════════════════════════════════════════

const CONTENT_GROUPS: { title: string; fields: { key: string; label: string; multiline?: boolean }[] }[] = [
  {
    title: "Hero Section",
    fields: [
      { key: "heroTagline", label: "Hero Tagline" },
      { key: "heroHeading", label: "Hero Heading", multiline: true },
      { key: "heroDescription", label: "Hero Description", multiline: true },
    ],
  },
  {
    title: "Trust Badges",
    fields: [
      { key: "trustBadge1Value", label: "Badge 1 Value" },
      { key: "trustBadge1Label", label: "Badge 1 Label" },
      { key: "trustBadge2Value", label: "Badge 2 Value" },
      { key: "trustBadge2Label", label: "Badge 2 Label" },
      { key: "trustBadge3Value", label: "Badge 3 Value" },
      { key: "trustBadge3Label", label: "Badge 3 Label" },
      { key: "trustBadge4Value", label: "Badge 4 Value" },
      { key: "trustBadge4Label", label: "Badge 4 Label" },
    ],
  },
  {
    title: "Categories Section",
    fields: [
      { key: "categoriesTitle", label: "Title" },
      { key: "categoriesSubtitle", label: "Subtitle", multiline: true },
    ],
  },
  {
    title: "Products Section",
    fields: [
      { key: "productsTitle", label: "Title" },
      { key: "productsSubtitle", label: "Subtitle", multiline: true },
    ],
  },
  {
    title: "Why VTSE",
    fields: [
      { key: "whyTitle", label: "Title" },
      { key: "whySubtitle", label: "Subtitle", multiline: true },
      { key: "whyCard1Title", label: "Card 1 Title" },
      { key: "whyCard1Desc", label: "Card 1 Description", multiline: true },
      { key: "whyCard2Title", label: "Card 2 Title" },
      { key: "whyCard2Desc", label: "Card 2 Description", multiline: true },
      { key: "whyCard3Title", label: "Card 3 Title" },
      { key: "whyCard3Desc", label: "Card 3 Description", multiline: true },
      { key: "whyCard4Title", label: "Card 4 Title" },
      { key: "whyCard4Desc", label: "Card 4 Description", multiline: true },
      { key: "whyCard5Title", label: "Card 5 Title" },
      { key: "whyCard5Desc", label: "Card 5 Description", multiline: true },
      { key: "whyCard6Title", label: "Card 6 Title" },
      { key: "whyCard6Desc", label: "Card 6 Description", multiline: true },
    ],
  },
  {
    title: "Specs Showcase",
    fields: [
      { key: "specsTitle", label: "Title" },
      { key: "specsSubtitle", label: "Subtitle" },
      { key: "specCard1Value", label: "Card 1 Value" },
      { key: "specCard1Label", label: "Card 1 Label" },
      { key: "specCard1Desc", label: "Card 1 Description", multiline: true },
      { key: "specCard2Value", label: "Card 2 Value" },
      { key: "specCard2Label", label: "Card 2 Label" },
      { key: "specCard2Desc", label: "Card 2 Description", multiline: true },
      { key: "specCard3Value", label: "Card 3 Value" },
      { key: "specCard3Label", label: "Card 3 Label" },
      { key: "specCard3Desc", label: "Card 3 Description", multiline: true },
      { key: "specCard4Value", label: "Card 4 Value" },
      { key: "specCard4Label", label: "Card 4 Label" },
      { key: "specCard4Desc", label: "Card 4 Description", multiline: true },
    ],
  },
  {
    title: "Certificates Section",
    fields: [
      { key: "certificatesTitle", label: "Title" },
      { key: "certificatesSubtitle", label: "Subtitle" },
    ],
  },
  {
    title: "About Section",
    fields: [
      { key: "aboutTitle", label: "Title" },
      { key: "aboutDescription", label: "Description", multiline: true },
      { key: "aboutStat1Value", label: "Stat 1 Value" },
      { key: "aboutStat1Label", label: "Stat 1 Label" },
      { key: "aboutStat2Value", label: "Stat 2 Value" },
      { key: "aboutStat2Label", label: "Stat 2 Label" },
      { key: "aboutStat3Value", label: "Stat 3 Value" },
      { key: "aboutStat3Label", label: "Stat 3 Label" },
      { key: "aboutStat4Value", label: "Stat 4 Value" },
      { key: "aboutStat4Label", label: "Stat 4 Label" },
    ],
  },
  {
    title: "Clients Section",
    fields: [
      { key: "clientsTitle", label: "Title" },
      { key: "clientsSubtitle", label: "Subtitle" },
    ],
  },
  {
    title: "Testimonials Section",
    fields: [
      { key: "testimonialsTitle", label: "Title" },
      { key: "testimonialsSubtitle", label: "Subtitle" },
    ],
  },
  {
    title: "AI CTA Section",
    fields: [
      { key: "aiCtaTitle", label: "Title" },
      { key: "aiCtaDescription", label: "Description", multiline: true },
    ],
  },
  {
    title: "Contact Section",
    fields: [
      { key: "contactTitle", label: "Title" },
      { key: "contactSubtitle", label: "Subtitle" },
    ],
  },
  {
    title: "Blog Section",
    fields: [
      { key: "blogTitle", label: "Title" },
      { key: "blogSubtitle", label: "Subtitle" },
    ],
  },
  {
    title: "FAQ Section",
    fields: [
      { key: "faqTitle", label: "Title" },
      { key: "faqSubtitle", label: "Subtitle" },
    ],
  },
  {
    title: "Footer",
    fields: [
      { key: "footerTagline", label: "Footer Tagline" },
    ],
  },
];

function ContentTab({ toast }: { toast: ToastFn }) {
  const [content, setContent] = useState<any>({});
  const [original, setOriginal] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch("/api/admin/content")
      .then(data => {
        if (cancelled) return;
        const c = data || {};
        setContent(c);
        setOriginal(c);
        setError(null);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e.message || "Failed to load content");
        toast("Failed to load content", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [reloadKey, toast]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey(k => k + 1);
  }, []);

  const setField = (k: string, v: any) =>
    setContent((prev: any) => ({ ...prev, [k]: v }));

  const dirty = JSON.stringify(content) !== JSON.stringify(original);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Send all editable text fields + preserve id & sectionAlignments
      const payload: any = { id: "content-1" };
      for (const g of CONTENT_GROUPS) {
        for (const f of g.fields) {
          payload[f.key] = content[f.key] ?? "";
        }
      }
      if (content.sectionAlignments) payload.sectionAlignments = content.sectionAlignments;
      await adminPost("/api/admin/content", payload);
      setOriginal(content);
      toast("Content saved");
    } catch (e: any) {
      toast(e.message || "Save failed", "error");
    }
    setSaving(false);
  };

  if (loading) return <Spinner label="Loading content..." />;
  if (error) return <ErrorState msg={error} onRetry={reload} />;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sticky top-[60px] z-20 bg-[#F5F7FA] py-2">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23]">Website Content</h2>
          <p className="text-sm text-slate-500">Edit homepage text — changes apply after save.</p>
        </div>
        <div className="flex items-center gap-2">
          {dirty ? (
            <span className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
              Unsaved changes
            </span>
          ) : null}
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white text-sm font-semibold disabled:opacity-50 shadow-md hover:shadow-lg transition-shadow"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save Content
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CONTENT_GROUPS.map(g => (
          <div key={g.title} className="glass-card rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#0F2B23] uppercase tracking-wide mb-3">{g.title}</h3>
            <div className="space-y-3">
              {g.fields.map(f => (
                <Field
                  key={f.key}
                  label={f.label}
                  full
                >
                  {f.multiline ? (
                    <Textarea
                      rows={2}
                      value={content[f.key] ?? ""}
                      onChange={e => setField(f.key, e.target.value)}
                    />
                  ) : (
                    <Input
                      value={content[f.key] ?? ""}
                      onChange={e => setField(f.key, e.target.value)}
                    />
                  )}
                </Field>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Reviews tab — approve / unapprove / delete
// ═══════════════════════════════════════════════════════════════

function ReviewsTab({ toast }: { toast: ToastFn }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<any[]>("/api/admin/reviews")
      .then(data => {
        if (cancelled) return;
        setItems(Array.isArray(data) ? data : []);
        setError(null);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e.message || "Failed to load");
        toast("Failed to load reviews", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [reloadKey, toast]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey(k => k + 1);
  }, []);

  const toggleApprove = async (r: any) => {
    try {
      await adminPut("/api/admin/reviews", { id: r.id, approved: !r.approved });
      toast(r.approved ? "Review unapproved" : "Review approved");
      reload();
    } catch (e: any) { toast(e.message || "Failed", "error"); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      await adminDelete(`/api/admin/reviews?id=${encodeURIComponent(id)}`);
      toast("Review deleted");
      reload();
    } catch (e: any) { toast(e.message || "Delete failed", "error"); }
  };

  if (loading) return <Spinner label="Loading reviews..." />;
  if (error) return <ErrorState msg={error} onRetry={reload} />;

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-[#0F2B23]">
          Reviews <span className="text-slate-400 text-base">({items.length})</span>
        </h2>
        <p className="text-sm text-slate-500">Approve customer reviews to show them on site.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map(r => (
          <div key={r.id} className="glass-card rounded-2xl p-4">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-800 truncate">
                  {r.customerName || "Anonymous"}
                </h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-500">
                    {r.companyName ? `${r.companyName} · ` : ""}{r.city || "—"}
                  </span>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium shrink-0 ${
                r.approved ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
              }`}>
                {r.approved ? "Approved" : "Pending"}
              </span>
            </div>

            <div className="flex items-center gap-1 mb-2">
              {[1, 2, 3, 4, 5].map(n => (
                <Star
                  key={n}
                  size={14}
                  className={n <= (r.rating || 0) ? "fill-[#E6A23C] text-[#E6A23C]" : "text-slate-200"}
                />
              ))}
              <span className="text-xs text-slate-500 ml-1">{r.rating}/5</span>
            </div>

            <p className="text-sm text-slate-600 line-clamp-3 mb-3">{r.reviewText || "—"}</p>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => toggleApprove(r)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  r.approved
                    ? "bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200"
                    : "bg-green-50 text-green-700 hover:bg-green-100 border border-green-200"
                }`}
              >
                {r.approved ? <X size={12} /> : <Check size={12} />}
                {r.approved ? "Unapprove" : "Approve"}
              </button>
              <button
                onClick={() => handleDelete(r.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="col-span-full text-center py-12 text-slate-400">No reviews yet.</p>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Generic list tab — used for Blog, Clients, Certificates, FAQ,
// Footer Contacts, Social Links (each: list + add + delete)
// ═══════════════════════════════════════════════════════════════

interface GenericTabConfig {
  tableName: string;             // e.g. "blog", "clients"
  title: string;                 // e.g. "Blog"
  icon: any;
  listColumns: { key: string; label: string; multiline?: boolean; isImage?: boolean }[];
  formFields: { key: string; label: string; type?: "text" | "textarea" | "number" | "image"; full?: boolean }[];
}

function GenericListTab({
  tableName, title, icon: Icon, listColumns, formFields, toast,
}: GenericTabConfig & { toast: ToastFn }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<any>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<any[]>(`/api/admin/${tableName}`)
      .then(data => {
        if (cancelled) return;
        setItems(Array.isArray(data) ? data : []);
        setError(null);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e.message || "Failed to load");
        toast(`Failed to load ${title.toLowerCase()}`, "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [tableName, title, reloadKey, toast]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadKey(k => k + 1);
  }, []);

  const resetForm = () => {
    const blank: any = {};
    formFields.forEach(f => {
      blank[f.key] = f.type === "image" ? [] : "";
    });
    setForm(blank);
  };

  const startEdit = (item: any) => {
    const pre: any = {};
    formFields.forEach(f => {
      if (f.type === "image") {
        // Images are stored as a single URL string OR as an array — normalize to array.
        const v = item[f.key];
        pre[f.key] = Array.isArray(v)
          ? v
          : v
          ? [v]
          : [];
      } else {
        pre[f.key] = item[f.key] ?? "";
      }
    });
    setForm(pre);
    setEditingId(item.id);
    setShowForm(true);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelForm = () => {
    setEditingId(null);
    setShowForm(false);
    resetForm();
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: any = {};
      if (editingId) payload.id = editingId;
      formFields.forEach(f => {
        const v = form[f.key];
        if (f.type === "number") {
          payload[f.key] = v ? Number(v) : 0;
        } else if (f.type === "image") {
          // Collapse image arrays to a single URL string for storage.
          // (Backend stores a single logo / image URL column per row.)
          const arr = Array.isArray(v) ? v : v ? [v] : [];
          payload[f.key] = arr[0] ?? "";
        } else {
          payload[f.key] = v ?? "";
        }
      });
      if (editingId) {
        await adminPut(`/api/admin/${tableName}`, payload);
        toast(`${title} entry updated`);
      } else {
        await adminPost(`/api/admin/${tableName}`, payload);
        toast(`${title} entry added`);
      }
      resetForm();
      setShowForm(false);
      setEditingId(null);
      reload();
    } catch (e: any) {
      toast(e.message || "Save failed", "error");
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Delete this ${title.toLowerCase()} entry?`)) return;
    try {
      await adminDelete(`/api/admin/${tableName}?id=${encodeURIComponent(id)}`);
      toast(`${title} entry deleted`);
      reload();
    } catch (e: any) { toast(e.message || "Delete failed", "error"); }
  };

  if (loading) return <Spinner label={`Loading ${title.toLowerCase()}...`} />;
  if (error) return <ErrorState msg={error} onRetry={reload} />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23] flex items-center gap-2">
            <Icon className="w-6 h-6 text-[#0d6b6b]" />
            {title} <span className="text-slate-400 text-base">({items.length})</span>
          </h2>
        </div>
        <button
          onClick={() => { if (!showForm) resetForm(); setEditingId(null); setShowForm(s => !s); }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#E6A23C] to-[#F9A825] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow"
        >
          <Plus size={14} /> {showForm ? "Cancel" : "Add"}
        </button>
      </div>

      {showForm ? (
        <div className="glass-card rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${editingId ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
              {editingId ? "EDITING" : "NEW"}
            </span>
            <h3 className="text-sm font-semibold text-slate-700">
              {editingId ? `Editing ${title.toLowerCase()} entry` : `Add new ${title.toLowerCase()} entry`}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {formFields.map(f => (
              <Field key={f.key} label={f.label} full={f.full}>
                {f.type === "textarea" ? (
                  <Textarea rows={3} value={form[f.key] ?? ""} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
                ) : f.type === "image" ? (
                  <ImageUploader
                    images={Array.isArray(form[f.key]) ? form[f.key] : form[f.key] ? [form[f.key]] : []}
                    onChange={(imgs) => setForm({ ...form, [f.key]: imgs })}
                    label={`Upload ${f.label}`}
                    maxImages={1}
                  />
                ) : (
                  <Input type={f.type === "number" ? "number" : "text"} value={form[f.key] ?? ""} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
                )}
              </Field>
            ))}
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button
              onClick={cancelForm}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0d6b6b] text-white text-sm font-medium disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {editingId ? "Update" : "Save"}
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map(item => {
          // First non-image list column = title
          const titleCol = listColumns.find(c => !c.isImage) || listColumns[0];
          return (
          <div key={item.id} className="glass-card rounded-2xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                {/* Image thumbnail (logo) — first isImage column */}
                {listColumns.filter(c => c.isImage).map(c => {
                  const val = item[c.key];
                  const url = Array.isArray(val) ? val[0] : val;
                  return url ? (
                    <div key={c.key} className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
                      <img src={url} alt={item[titleCol.key] || "logo"} className="w-full h-full object-contain" />
                    </div>
                  ) : null;
                })}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 truncate">
                    {item[titleCol.key] || "Untitled"}
                  </h3>
                  <dl className="mt-1.5 space-y-1">
                    {listColumns.filter(c => !c.isImage && c.key !== titleCol.key).map(c => {
                      const val = item[c.key];
                      if (val === undefined || val === null || val === "") return null;
                      return (
                        <div key={c.key} className="text-xs">
                          <dt className="inline font-medium text-slate-500">{c.label}: </dt>
                          <dd className={`inline text-slate-700 ${c.multiline ? "" : "truncate"}`}>
                            {String(val)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => startEdit(item)}
                  className="p-2 text-[#0d6b6b] hover:bg-[#0d6b6b]/10 rounded-lg"
                  aria-label="Edit"
                >
                  <Edit size={14} />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  aria-label="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
          );
        })}
        {items.length === 0 && (
          <p className="col-span-full text-center py-12 text-slate-400">
            No {title.toLowerCase()} entries yet. Click &quot;Add&quot; to create one.
          </p>
        )}
      </div>
    </div>
  );
}

// Tab config for the 6 generic tabs (toast is injected by the caller)
const GENERIC_TABS: Record<string, GenericTabConfig> = {
  certificates: {
    tableName: "certificates",
    title: "Certificates",
    icon: Award,
    listColumns: [
      { key: "title", label: "Title" },
      { key: "issuer", label: "Issuer" },
      { key: "date", label: "Date" },
      { key: "description", label: "Description", multiline: true },
    ],
    formFields: [
      { key: "title", label: "Title" },
      { key: "issuer", label: "Issuer" },
      { key: "date", label: "Date" },
      { key: "description", label: "Description", type: "textarea", full: true },
    ],
  },
  blog: {
    tableName: "blog",
    title: "Blog",
    icon: Newspaper,
    listColumns: [
      { key: "title", label: "Title" },
      { key: "author", label: "Author" },
      { key: "subtitle", label: "Subtitle", multiline: true },
    ],
    formFields: [
      { key: "title", label: "Title" },
      { key: "subtitle", label: "Subtitle" },
      { key: "author", label: "Author" },
      { key: "content", label: "Content", type: "textarea", full: true },
    ],
  },
  clients: {
    tableName: "clients",
    title: "Clients",
    icon: Users,
    listColumns: [
      { key: "logo", label: "Logo", isImage: true },
      { key: "companyName", label: "Company" },
      { key: "industry", label: "Industry" },
      { key: "location", label: "Location" },
      { key: "shortDesc", label: "Short Description", multiline: true },
      { key: "testimonial", label: "Testimonial", multiline: true },
    ],
    formFields: [
      { key: "companyName", label: "Company Name" },
      { key: "industry", label: "Industry" },
      { key: "location", label: "Location" },
      { key: "logo", label: "Client Logo", type: "image", full: true },
      { key: "shortDesc", label: "Short Description", type: "textarea", full: true },
      { key: "testimonial", label: "Testimonial", type: "textarea", full: true },
    ],
  },
  faq: {
    tableName: "faqs",
    title: "FAQ",
    icon: HelpCircle,
    listColumns: [
      { key: "question", label: "Question" },
      { key: "category", label: "Category" },
      { key: "order", label: "Order" },
      { key: "answer", label: "Answer", multiline: true },
    ],
    formFields: [
      { key: "question", label: "Question", full: true },
      { key: "answer", label: "Answer", type: "textarea", full: true },
      { key: "category", label: "Category" },
      { key: "order", label: "Order", type: "number" },
    ],
  },
  footer: {
    tableName: "footerContacts",
    title: "Footer Contacts",
    icon: Phone,
    listColumns: [
      { key: "name", label: "Name" },
      { key: "role", label: "Role" },
      { key: "phone", label: "Phone" },
      { key: "whatsappNumber", label: "WhatsApp" },
      { key: "email", label: "Email" },
    ],
    formFields: [
      { key: "name", label: "Name" },
      { key: "role", label: "Role" },
      { key: "phone", label: "Phone" },
      { key: "whatsappNumber", label: "WhatsApp Number" },
      { key: "email", label: "Email" },
    ],
  },
  social: {
    tableName: "socialLinks",
    title: "Social Links",
    icon: Share2,
    listColumns: [
      { key: "platform", label: "Platform" },
      { key: "url", label: "URL" },
      { key: "icon", label: "Icon" },
      { key: "color", label: "Color" },
      { key: "order", label: "Order" },
    ],
    formFields: [
      { key: "platform", label: "Platform" },
      { key: "url", label: "URL", full: true },
      { key: "icon", label: "Icon (Lucide name)" },
      { key: "color", label: "Color (hex)" },
      { key: "order", label: "Order", type: "number" },
    ],
  },
};

// ═══════════════════════════════════════════════════════════════
// Main dashboard component
// ═══════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════
// Subscribers Tab — newsletter subscribers (Feature 1)
// ═══════════════════════════════════════════════════════════════
function SubscribersTab({ toast }: { toast: ToastFn }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<any[]>("/api/admin/subscribers")
      .then(data => { if (!cancelled) { setItems(Array.isArray(data) ? data : []); } })
      .catch(() => { if (!cancelled) toast("Failed to load subscribers", "error"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [reloadKey, toast]);

  const reload = () => { setLoading(true); setReloadKey(k => k + 1); };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this subscriber?")) return;
    try {
      await adminDelete(`/api/admin/subscribers?id=${encodeURIComponent(id)}`);
      toast("Subscriber deleted");
      reload();
    } catch (e: any) { toast(e.message || "Delete failed", "error"); }
  };

  const copyAllEmails = () => {
    const emails = items.map(s => s.email).filter(Boolean).join(", ");
    navigator.clipboard.writeText(emails);
    toast(`${items.length} emails copied to clipboard`);
  };

  if (loading) return <Spinner label="Loading subscribers..." />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-[#0F2B23] flex items-center gap-2">
          <Mail className="w-6 h-6 text-[#0d6b6b]" />
          Subscribers <span className="text-slate-400 text-base">({items.length})</span>
        </h2>
        {items.length > 0 && (
          <button onClick={copyAllEmails} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d6b6b] text-white text-sm font-semibold hover:bg-[#0F2B23]">
            Copy All Emails
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map(s => (
          <div key={s.id} className="glass-card rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 text-sm truncate">{s.email}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {s.subscribedAt ? new Date(s.subscribedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                </p>
              </div>
              <button onClick={() => handleDelete(s.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg shrink-0" aria-label="Delete">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="col-span-full text-center py-12 text-slate-400">No subscribers yet.</p>
        )}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// Quotes — View all quote requests from customers
// ═══════════════════════════════════════════════════════════════
function QuotesTab({ toast }: { toast: ToastFn }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    let cancelled = false;
    adminFetch<any[]>("/api/admin/quotes")
      .then(data => { if (!cancelled) setItems(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) toast("Failed to load quotes", "error"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [reloadKey, toast]);

  const reload = () => { setLoading(true); setReloadKey(k => k + 1); };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this quote request?")) return;
    try {
      await adminDelete(`/api/admin/quotes?id=${encodeURIComponent(id)}`);
      toast("Quote deleted");
      reload();
    } catch (e: any) { toast(e.message || "Delete failed", "error"); }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await adminPut("/api/admin/quotes", { id, status });
      toast("Status updated");
      reload();
    } catch (e: any) { toast(e.message || "Update failed", "error"); }
  };

  const copyContact = (item: any) => {
    const text = `${item.name}\n${item.company || ""}\n${item.mobile}\n${item.email || ""}\n${item.city || ""}\n${item.gst || ""}`;
    navigator.clipboard.writeText(text);
    toast("Contact info copied");
  };

  if (loading) return <Spinner label="Loading quotes..." />;

  const filtered = filter === "all" ? items : items.filter(q => q.status === filter);
  const pendingCount = items.filter(q => q.status === "pending").length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23] flex items-center gap-2">
            <FileText className="w-6 h-6 text-[#0d6b6b]" />
            Quotes <span className="text-slate-400 text-base">({items.length})</span>
            {pendingCount > 0 && <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-medium">{pendingCount} pending</span>}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <select value={filter} onChange={e => setFilter(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white">
            <option value="all">All ({items.length})</option>
            <option value="pending">Pending ({pendingCount})</option>
            <option value="contacted">Contacted</option>
            <option value="closed">Closed</option>
          </select>
          <button onClick={reload} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-50">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-center py-12 text-slate-400">No quote requests yet.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map(q => (
            <div key={q.id} className="glass-card rounded-2xl p-4">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-800">{q.name}</h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      q.status === "pending" ? "bg-amber-100 text-amber-700" :
                      q.status === "contacted" ? "bg-blue-100 text-blue-700" :
                      "bg-green-100 text-green-700"
                    }`}>{q.status || "pending"}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600">
                    {q.company && <div><span className="font-medium text-slate-400">Company:</span> {q.company}</div>}
                    {q.mobile && <div><span className="font-medium text-slate-400">Mobile:</span> <a href={`tel:${q.mobile}`} className="text-teal-600 hover:underline">{q.mobile}</a></div>}
                    {q.email && <div><span className="font-medium text-slate-400">Email:</span> <a href={`mailto:${q.email}`} className="text-teal-600 hover:underline">{q.email}</a></div>}
                    {q.city && <div><span className="font-medium text-slate-400">City:</span> {q.city}</div>}
                    {q.gst && <div><span className="font-medium text-slate-400">GST:</span> {q.gst}</div>}
                    {q.productId && <div><span className="font-medium text-slate-400">Product ID:</span> {q.productId}</div>}
                  </div>
                  {q.message && (
                    <div className="mt-2 p-2 rounded-lg bg-slate-50 text-xs text-slate-600">
                      {q.message}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <button onClick={() => copyContact(q)} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50" title="Copy contact">
                    <Copy size={14} />
                  </button>
                  <a
                    href={`https://wa.me/${(q.mobile || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello ${q.name}, regarding your quote request for VTSE products...`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg text-green-600 hover:bg-green-50"
                    title="WhatsApp"
                  >
                    <Phone size={14} />
                  </a>
                  <button onClick={() => handleStatusChange(q.id, q.status === "pending" ? "contacted" : q.status === "contacted" ? "closed" : "pending")} className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50" title="Change status">
                    <RefreshCw size={14} />
                  </button>
                  <button onClick={() => handleDelete(q.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// TOTP Setup — Hardware Token (Arduino)
// ═══════════════════════════════════════════════════════════════
function TOTPTab({ toast }: { toast: ToastFn }) {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [secret, setSecret] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verifyCode, setVerifyCode] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminFetch<any>("/api/admin/totp-status");
      setStatus(data);
    } catch (e: any) {
      toast("Failed to load TOTP status: " + e.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { reload(); }, [reload]);

  const handleGenerate = async () => {
    setActionLoading(true);
    try {
      const data = await adminPost<any>("/api/admin/totp-setup", { action: "generate" });
      setSecret(data.secret);
      setBackupCodes(data.backupCodes || []);
      toast("Secret generated! Program your Arduino now.");
      reload();
    } catch (e: any) {
      toast("Generate failed: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!verifyCode.trim()) { toast("Enter the 6-digit code from Arduino"); return; }
    setActionLoading(true);
    try {
      await adminPost<any>("/api/admin/totp-setup", { action: "verify", code: verifyCode });
      toast("TOTP enabled! Login now requires hardware token.");
      setVerifyCode("");
      setServerCode("");
      reload();
    } catch (e: any) {
      toast("Verify failed: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const [serverCode, setServerCode] = useState("");
  const [serverCodeTime, setServerCodeTime] = useState(0);

  const handleShowCode = async () => {
    setActionLoading(true);
    try {
      const data = await adminPost<any>("/api/admin/totp-setup", { action: "showcode" });
      setServerCode(data.currentCode);
      setServerCodeTime(data.secondsLeft);
      toast(`Server expects: ${data.currentCode} (${data.secondsLeft}s left)`);
    } catch (e: any) {
      toast("Failed: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDisable = async () => {
    if (!verifyCode.trim()) { toast("Enter current code to disable"); return; }
    setActionLoading(true);
    try {
      await adminPost<any>("/api/admin/totp-setup", { action: "disable", code: verifyCode });
      toast("TOTP disabled.");
      setVerifyCode("");
      setSecret("");
      setBackupCodes([]);
      reload();
    } catch (e: any) {
      toast("Disable failed: " + e.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-teal-600" /></div>;

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Cpu className="w-5 h-5 text-teal-600" />
        <h2 className="text-lg font-bold text-slate-900">Hardware Token (TOTP) Setup</h2>
      </div>
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-700">Status</p>
            <p className={"text-lg font-bold " + (status?.enabled ? "text-green-600" : "text-slate-400")}>
              {status?.enabled ? "Enabled" : "Disabled"}
            </p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p>Secret: {status?.hasSecret ? "Generated" : "Not set"}</p>
            <p>Backup codes: {status?.backupCodes || 0}</p>
          </div>
        </div>
      </div>
      {!status?.enabled && (
        <div className="glass-card rounded-xl p-5 space-y-3">
          <h3 className="font-semibold text-sm text-slate-800">Step 1: Generate Secret</h3>
          <button onClick={handleGenerate} disabled={actionLoading} className="px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 disabled:opacity-50">
            {actionLoading ? "Generating..." : "Generate Secret"}
          </button>
          {secret && (
            <>
              <div className="mt-3 p-3 rounded-lg bg-slate-900 text-green-400 font-mono text-sm break-all">{secret}</div>

              {/* Phone App QR Code — Google Authenticator / Authy */}
              <div className="mt-4 p-4 rounded-lg bg-blue-50 border border-blue-200">
                <p className="text-sm font-bold text-blue-800 mb-2">📱 Easiest Method: Use Phone App</p>
                <p className="text-xs text-blue-600 mb-3">Scan this QR code with Google Authenticator or Authy app. Your phone is always time-synced — no Arduino needed!</p>
                <div className="bg-white p-3 rounded-lg inline-block mx-auto">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`otpauth://totp/VTSE:admin@vtse.in?secret=${secret}&issuer=VTSE&period=30&digits=6`)}`}
                    alt="TOTP QR Code"
                    width="200"
                    height="200"
                  />
                </div>
                <p className="text-xs text-blue-500 mt-2 text-center">
                  1. Install "Google Authenticator" app<br />
                  2. Scan this QR code<br />
                  3. Enter the 6-digit code below
                </p>
              </div>

              {/* Manual entry for phone app */}
              <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-600 mb-1">Can't scan? Enter manually in app:</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Account:</span>
                  <code className="text-xs bg-white px-2 py-0.5 rounded border">admin@vtse.in</code>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-slate-500">Key:</span>
                  <code className="text-xs bg-white px-2 py-0.5 rounded border font-mono">{secret}</code>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-slate-500">Type:</span>
                  <code className="text-xs bg-white px-2 py-0.5 rounded border">Time-based (30s)</code>
                </div>
              </div>
            </>
          )}
          {backupCodes.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-slate-600 mb-2">Backup Codes (save these):</p>
              <div className="grid grid-cols-2 gap-1">
                {backupCodes.map((code, i) => (
                  <div key={i} className="px-2 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 font-mono text-xs text-center">{code}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {status?.hasSecret && !status?.enabled && (
        <div className="glass-card rounded-xl p-5 space-y-3">
          <h3 className="font-semibold text-sm text-slate-800">Step 2: Verify Code</h3>
          <p className="text-xs text-slate-500">Enter the 6-digit code from your phone app (Google Authenticator).</p>

          {/* Show Current Server Code — for debugging/comparison */}
          <div className="flex items-center gap-2 mb-2">
            <button onClick={handleShowCode} disabled={actionLoading} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-50">
              Show Server Code
            </button>
            {serverCode && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Server expects:</span>
                <span className="px-3 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 font-mono text-lg font-bold tracking-widest">{serverCode}</span>
                <span className="text-xs text-slate-400">({serverCodeTime}s left)</span>
              </div>
            )}
          </div>
          {serverCode && (
            <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">
              ⚠️ Compare this code with your Arduino LCD. If they match, enter it below. If they DON'T match, your Arduino secret or time is wrong.
            </p>
          )}

          <div className="flex items-center gap-2">
            <input type="text" value={verifyCode} onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="w-32 px-3 py-2 rounded-lg border border-slate-200 text-center text-xl font-bold tracking-widest" maxLength={6} />
            <button onClick={handleVerify} disabled={actionLoading} className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50">
              {actionLoading ? "Verifying..." : "Verify & Enable"}
            </button>
          </div>
        </div>
      )}
      {status?.enabled && (
        <div className="glass-card rounded-xl p-5 space-y-3 border-red-200">
          <h3 className="font-semibold text-sm text-red-700">Disable TOTP</h3>
          <input type="text" value={verifyCode} onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="w-32 px-3 py-2 rounded-lg border border-slate-200 text-center text-xl font-bold tracking-widest" maxLength={6} />
          <button onClick={handleDisable} disabled={actionLoading} className="ml-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50">
            {actionLoading ? "Disabling..." : "Disable TOTP"}
          </button>
        </div>
      )}
      <div className="glass-card rounded-xl p-5">
        <h3 className="font-semibold text-sm text-slate-800 mb-2">Arduino Setup</h3>
        <ol className="text-xs text-slate-600 space-y-1 list-decimal list-inside">
          <li>Get Arduino Uno + DS3231 RTC + 16x2 LCD I2C</li>
          <li>Wire: SDA-A4, SCL-A5, VCC=5V, GND=GND</li>
          <li>Install: RTClib, LiquidCrystal_I2C, SHA1</li>
          <li>Upload totp-token.ino to Arduino</li>
          <li>Paste secret into SECRET variable</li>
          <li>Re-upload — LCD shows 6-digit code</li>
          <li>Enter that code above to enable</li>
        </ol>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Images Tab — manage hero, category, about section images
// Upload custom image OR reset to default
// ═══════════════════════════════════════════════════════════════

const SITE_IMAGES = [
  { key: "hero", label: "Hero / Landing Page", description: "Main background image on homepage hero section", defaultPath: "/images/hero-bg.jpg" },
  { key: "about", label: "About VTSE Section", description: "Factory image shown in the About section on homepage", defaultPath: "/images/about-factory.jpg" },
  { key: "category-cat-commercial-kitchen", label: "Category: Commercial Kitchen", description: "Image for the Commercial Kitchen Equipments category card", defaultPath: "/images/cat-commercial.jpg" },
  { key: "category-cat-food-processing", label: "Category: Food Processing", description: "Image for the Food Processing Machinery category card", defaultPath: "/images/cat-food-processing.jpg" },
] as const;

function ImagesTab({ toast }: { toast: ToastFn }) {
  const [status, setStatus] = useState<Record<string, { hasCustom: boolean; default: string }>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [resetting, setResetting] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Get admin auth headers — sends Bearer token so the worker auth check passes.
  // Note: for multipart/form-data uploads we DON'T set Content-Type (browser sets it
  // with the boundary automatically). This returns headers WITHOUT Content-Type when
  // a token is present.
  const getAuthHeaders = (isFormData = false) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("vtse_admin_token") : null;
    if (isFormData) {
      // multipart/form-data: browser sets Content-Type with boundary — don't override
      return token ? { Authorization: `Bearer ${token}` } : {};
    }
    return token ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` } : { "Content-Type": "application/json" };
  };

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch("/api/admin/images", { headers: getAuthHeaders() })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Failed to load image status"))))
      .then((data) => { if (mounted) setStatus(data); })
      .catch(() => { if (mounted) setStatus({}); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [reloadKey]);

  const handleUpload = async (key: string, file: File) => {
    if (!file.type.startsWith("image/")) {
      toast("Please select an image file (JPG, PNG, WebP)", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Image too large. Max 5MB. Please compress it first.", "error");
      return;
    }
    setUploading(key);
    try {
      // Direct binary upload (multipart/form-data) — more reliable than base64.
      // Browser handles the file natively, no encoding overhead, no JSON size limits.
      const formData = new FormData();
      formData.append("file", file);
      const resp = await fetch(`/api/admin/upload/${key}`, {
        method: "POST",
        headers: getAuthHeaders(true), // no Content-Type for FormData
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok || data.error) throw new Error(data.error || "Upload failed");
      toast(`${SITE_IMAGES.find((s) => s.key === key)?.label} image updated! Changes are live.`, "success");
      // Notify other open tabs (e.g. homepage) that an image was updated so they refresh
      try { localStorage.setItem("vtse_image_updated", String(Date.now())); } catch {}
      setReloadKey((k) => k + 1);
    } catch (e: any) {
      toast(e.message || "Upload failed", "error");
    } finally {
      setUploading(null);
    }
  };

  const handleReset = async (key: string) => {
    if (!confirm(`Reset this image to default? The custom image will be removed.`)) return;
    setResetting(key);
    try {
      const resp = await fetch(`/api/admin/reset/${key}`, { method: "DELETE", headers: getAuthHeaders() });
      const data = await resp.json();
      if (!resp.ok || data.error) throw new Error(data.error || "Reset failed");
      toast(`${SITE_IMAGES.find((s) => s.key === key)?.label} reset to default.`, "success");
      try { localStorage.setItem("vtse_image_updated", String(Date.now())); } catch {}
      setReloadKey((k) => k + 1);
    } catch (e: any) {
      toast(e.message || "Reset failed", "error");
    } finally {
      setResetting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
        <h3 className="font-semibold text-teal-900 text-sm mb-1 flex items-center gap-2">
          <ImageIcon className="w-4 h-4" /> Site Images Management
        </h3>
        <p className="text-teal-700 text-xs">
          Upload custom images for the homepage hero, category cards, and About section.
          Changes are live instantly. If you don&apos;t like a change, click &quot;Reset to Default&quot;
          to restore the original image.
        </p>
      </div>

      <div className="grid gap-5">
        {SITE_IMAGES.map((img) => {
          const s = status[img.key] || { hasCustom: false, default: img.defaultPath };
          const imageUrl = `/api/site-image/${img.key}?t=${reloadKey}`;
          return (
            <div key={img.key} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="grid md:grid-cols-[300px_1fr] gap-0">
                {/* Image preview */}
                <div className="relative bg-slate-100 aspect-video md:aspect-auto md:h-48">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={img.label}
                    className="w-full h-full object-cover"
                  />
                  {s.hasCustom && (
                    <span className="absolute top-2 right-2 bg-teal-600 text-white text-[10px] font-semibold px-2 py-1 rounded-full shadow">
                      Custom
                    </span>
                  )}
                </div>
                {/* Info + actions */}
                <div className="p-4 flex flex-col">
                  <h4 className="font-semibold text-slate-900 text-sm">{img.label}</h4>
                  <p className="text-slate-500 text-xs mt-1 mb-3 flex-1">{img.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <label className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      uploading === img.key ? "bg-slate-300 text-slate-500" : "bg-teal-600 text-white hover:bg-teal-700"
                    }`}>
                      {uploading === img.key ? (
                        <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading...</>
                      ) : (
                        <><Upload className="w-3.5 h-3.5" /> Upload New</>
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploading === img.key}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUpload(img.key, f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {s.hasCustom && (
                      <button
                        onClick={() => handleReset(img.key)}
                        disabled={resetting === img.key}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
                      >
                        {resetting === img.key ? (
                          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Resetting...</>
                        ) : (
                          <><RotateCcw className="w-3.5 h-3.5" /> Reset to Default</>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2">
                    Default: <code className="bg-slate-50 px-1 rounded">{img.defaultPath}</code>
                    {s.hasCustom ? " · Custom image is active" : " · Using default"}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Gallery Picker — modal that lets admin pick an image from existing products
// instead of uploading from device. Shows a searchable grid of ALL product images.
// ═══════════════════════════════════════════════════════════════

function GalleryPicker({ currentImages, onPick }: { currentImages: string[]; onPick: (url: string) => void }) {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open || products.length > 0) return;
    setLoading(true);
    fetch("https://vtse-api.vtse-rjt.workers.dev/api/products/list")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => { setProducts(data); setLoading(false); })
      .catch(() => { setProducts([]); setLoading(false); });
  }, [open, products.length]);

  const getImageUrl = (p: any) => {
    if (p.imageUrl) return `https://vtse-api.vtse-rjt.workers.dev${p.imageUrl}`;
    if (Array.isArray(p.images) && p.images.length > 0 && p.images[0]) {
      const img = p.images[0];
      if (typeof img === "string") {
        if (img.startsWith("http")) return img;
        if (img.startsWith("data:")) return img;
        return `https://vtse-api.vtse-rjt.workers.dev${img}`;
      }
    }
    return `https://vtse-api.vtse-rjt.workers.dev/api/products/${p.id}/image`;
  };

  const filtered = products.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (p.name || "").toLowerCase().includes(q) || (p.model || "").toLowerCase().includes(q);
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition-colors"
      >
        <Images size={14} /> Upload from Gallery
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Images className="w-4 h-4 text-purple-600" /> Pick Image from Gallery
              </h3>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>

            {/* Search */}
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product name or model..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                />
              </div>
            </div>

            {/* Image Grid */}
            <div className="flex-1 overflow-y-auto p-3">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">No images found.</div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                  {filtered.map((p) => {
                    const imgUrl = getImageUrl(p);
                    const isAlreadyAdded = currentImages.includes(imgUrl);
                    return (
                      <div
                        key={p.id}
                        onClick={() => { if (!isAlreadyAdded) { onPick(imgUrl); } }}
                        className={`group relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${
                          isAlreadyAdded ? "border-green-500 opacity-60 cursor-not-allowed" : "border-transparent hover:border-purple-500"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imgUrl} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                        {/* Overlay with product name */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-1.5">
                          <p className="text-white text-[8px] font-medium truncate">{p.name}</p>
                        </div>
                        {/* Already added badge */}
                        {isAlreadyAdded && (
                          <div className="absolute top-1 right-1 bg-green-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                            Added
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-200 flex items-center justify-between">
              <p className="text-[11px] text-slate-500">Click any image to add it to this product. Already added images are marked green.</p>
              <button onClick={() => setOpen(false)} className="px-4 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-medium hover:bg-slate-800">
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// Gallery Tab — shows ALL product images in a grid.
// Admin can browse, search, download, and copy image URLs.
// When editing a product, images can be picked from this gallery.
// ═══════════════════════════════════════════════════════════════

function GalleryTab({ toast }: { toast: ToastFn }) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedImage, setSelectedImage] = useState<{ url: string; productName: string; productId: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Fetch all products — each has imageUrl field pointing to /api/products/:id/image
    fetch("https://vtse-api.vtse-rjt.workers.dev/api/products/list")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => { if (!cancelled) { setProducts(data); setLoading(false); } })
      .catch(() => { if (!cancelled) { setProducts([]); setLoading(false); } });
    return () => { cancelled = true; };
  }, []);

  // Filter products by search
  const filtered = products.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (p.name || "").toLowerCase().includes(q) || (p.model || "").toLowerCase().includes(q);
  });

  // Build full image URL from product
  const getImageUrl = (p: any) => {
    if (p.imageUrl) return `https://vtse-api.vtse-rjt.workers.dev${p.imageUrl}`;
    if (Array.isArray(p.images) && p.images.length > 0 && p.images[0]) {
      const img = p.images[0];
      if (typeof img === "string") {
        if (img.startsWith("http")) return img;
        if (img.startsWith("data:")) return img;
        return `https://vtse-api.vtse-rjt.workers.dev${img}`;
      }
    }
    return `https://vtse-api.vtse-rjt.workers.dev/api/products/${p.id}/image`;
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard?.writeText(url).then(() => toast("Image URL copied!", "success")).catch(() => toast("Copy failed", "error"));
  };

  const handleDownload = async (url: string, name: string) => {
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `${name.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.jpg`;
      a.click();
      URL.revokeObjectURL(objUrl);
      toast("Image downloaded", "success");
    } catch {
      toast("Download failed", "error");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header + Search */}
      <div className="bg-teal-50 border border-teal-200 rounded-lg p-4">
        <h3 className="font-semibold text-teal-900 text-sm mb-1 flex items-center gap-2">
          <Images className="w-4 h-4" /> Product Image Gallery
        </h3>
        <p className="text-teal-700 text-xs mb-3">
          All product images in one place. Click to enlarge, copy URL, or download. {filtered.length} images shown.
        </p>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or model..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
        </div>
      </div>

      {/* Image Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-sm">No products found.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {filtered.map((p) => {
            const imgUrl = getImageUrl(p);
            return (
              <div key={p.id} className="group relative bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                {/* Image */}
                <div className="aspect-square bg-slate-100 overflow-hidden cursor-pointer" onClick={() => setSelectedImage({ url: imgUrl, productName: p.name, productId: p.id })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imgUrl} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                </div>
                {/* Info */}
                <div className="p-2">
                  <p className="text-[10px] font-medium text-slate-700 truncate" title={p.name}>{p.name}</p>
                  <p className="text-[9px] text-slate-400 font-mono">{p.model}</p>
                </div>
                {/* Hover actions */}
                <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); handleCopyUrl(imgUrl); }}
                    className="w-7 h-7 rounded-lg bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
                    title="Copy URL"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDownload(imgUrl, p.name); }}
                    className="w-7 h-7 rounded-lg bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
                    title="Download"
                  >
                    <Download size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-screen image preview modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center"
            >
              <X size={16} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selectedImage.url} alt={selectedImage.productName} className="max-w-full max-h-[70vh] object-contain" />
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{selectedImage.productName}</p>
                <p className="text-xs text-slate-400 font-mono truncate">{selectedImage.url}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleCopyUrl(selectedImage.url)}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700 flex items-center gap-1.5"
                >
                  <Copy size={12} /> Copy URL
                </button>
                <button
                  onClick={() => handleDownload(selectedImage.url, selectedImage.productName)}
                  className="px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-medium hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <Download size={12} /> Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<TabId>("dashboard");
  const { toast, node: toastNode } = useToast();

  const logout = () => {
    try { localStorage.removeItem("vtse_admin_token"); } catch { /* ignore */ }
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      {/* Top bar */}
      <header className="bg-teal-gradient text-white sticky top-0 z-30 shadow-md">
        <div className="px-4 lg:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-none">VTSE Admin Panel</h1>
              <p className="text-teal-100 text-[11px] mt-1">Manage website content</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/90 hover:bg-red-500 text-sm font-medium transition-colors"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* Mobile top tabs */}
      <nav
        className="lg:hidden bg-white border-b border-slate-200 sticky top-[57px] z-20 overflow-x-auto no-scrollbar"
        aria-label="Admin sections"
      >
        <div className="flex gap-1 p-2 min-w-max">
          {TABS.map(t => {
            const ActiveIcon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active ? "bg-[#0d6b6b] text-white shadow-sm" : "text-slate-700 hover:bg-slate-100"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <ActiveIcon size={14} /> {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Desktop sidebar */}
        <aside
          className="hidden lg:flex flex-col w-60 bg-white border-r border-slate-200 p-3 gap-1 sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto"
          aria-label="Admin sections"
        >
          {TABS.map(t => {
            const ActiveIcon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active ? "bg-[#0d6b6b] text-white shadow-md" : "text-slate-700 hover:bg-slate-100"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <ActiveIcon size={16} /> {t.label}
              </button>
            );
          })}
          <div className="mt-auto p-3 rounded-xl bg-gradient-to-br from-[#0F2B23]/5 to-[#0d6b6b]/5 border border-[#0d6b6b]/10">
            <p className="text-[10px] text-slate-500 leading-relaxed">
              VTSE Admin · v1.0<br />
              Bearer-token auth via <code className="text-[#0d6b6b]">vtse_admin_token</code>.
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1400px] mx-auto w-full overflow-y-auto" style={{ maxHeight: "calc(100vh - 57px)" }}>
          {tab === "dashboard" && <DashboardTab toast={toast} />}
          {tab === "products" && <ProductsTab toast={toast} />}
          {tab === "qr" && <QRCodeTab toast={toast} />}
          {tab === "homepage" && <HomepageProductsTab toast={toast} />}
          {tab === "posters" && <QRPostersTab toast={toast} />}
          {tab === "categories" && <CategoriesTab toast={toast} />}
          {tab === "content" && <ContentTab toast={toast} />}
          {tab === "images" && <ImagesTab toast={toast} />}
          {tab === "gallery" && <GalleryTab toast={toast} />}
          {tab === "reviews" && <ReviewsTab toast={toast} />}
          {tab === "certificates" && (
            <GenericListTab {...GENERIC_TABS.certificates} toast={toast} />
          )}
          {tab === "blog" && (
            <GenericListTab {...GENERIC_TABS.blog} toast={toast} />
          )}
          {tab === "clients" && (
            <GenericListTab {...GENERIC_TABS.clients} toast={toast} />
          )}
          {tab === "faq" && (
            <GenericListTab {...GENERIC_TABS.faq} toast={toast} />
          )}
          {tab === "footer" && (
            <GenericListTab {...GENERIC_TABS.footer} toast={toast} />
          )}
          {tab === "totp" && <TOTPTab toast={toast} />}
          {tab === "social" && (
            <GenericListTab {...GENERIC_TABS.social} toast={toast} />
          )}
          {tab === "subscribers" && <SubscribersTab toast={toast} />}
          {tab === "quotes" && <QuotesTab toast={toast} />}
        </main>
      </div>

      {toastNode}
    </div>
  );
}
