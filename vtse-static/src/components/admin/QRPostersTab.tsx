"use client";

/**
 * QRPostersTab — VTSE Product Catalogue (A4 Portrait)
 *
 * EXACT theme spec:
 * - Navy Blue: #071D49 | Royal Blue: #1266D5 | Light Blue: #EAF3FF | White: #FFFFFF
 * - A4 Portrait: 210mm × 297mm (2480×3508 @ 300 DPI)
 *
 * LAYOUT:
 * 1. HEADER: Logo + company name (left) + category (right) + royal blue divider
 * 2. PRODUCT TITLE: Large bold navy + blue accent line
 * 3. PRODUCT AREA: Large photo (left) + Key Features panel (right) - white cards w/ shadows
 * 4. DETAILS AREA: Description panel + Technical specs (labels + values, hide empty)
 * 5. QR AREA: Bottom-right, "Scan for More Details", navy border + royal blue corners
 * 6. FOOTER: Navy curved bg + company name + blue wave accents
 */

import { useEffect, useState, useRef, useMemo } from "react";
import { QRCodeCanvas } from "qrcode.react";
import jsPDF from "jspdf";
import JSZip from "jszip";
import {
  Search, Download, FileText, Loader2, RefreshCw, Image as ImageIcon,
  X, Package, AlertCircle, Archive,
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  model?: string;
  shortDesc?: string;
  fullDesc?: string;
  capacity?: string;
  power?: string;
  warranty?: string;
  weight?: string;
  dimensions?: string;
  stockStatus?: string;
  badge?: string;
  rating?: number;
  slug?: string;
  techSpecs?: [string, string][] | { label: string; value: string }[];
  keyFeatures?: string[];
  images?: string[];
  imageUrl?: string;
  mainCategoryId?: string;
  subcategoryId?: string;
  [k: string]: any;
}

interface ToastFn {
  (msg: string, type?: "success" | "error"): void;
}

const SITE_BASE = "https://vke-vidhi.com";
const API_BASE = "https://vtse-api.vtse-rjt.workers.dev";
const PHONE_DISPLAY = "+91 99985 28142";
const EMAIL = "vtse.rjt@gmail.com";

// EXACT brand colors from spec
const NAVY = "#071D49";
const ROYAL_BLUE = "#1266D5";
const LIGHT_BLUE = "#EAF3FF";
const WHITE = "#FFFFFF";

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const inputCls = "px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1266D5]/30 focus:border-[#1266D5] transition-colors";
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim().slice(0, 80);
}

function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin text-[#1266D5]" />
      {label ? <p className="mt-3 text-sm">{label}</p> : null}
    </div>
  );
}

export default function QRPostersTab({ toast }: { toast: ToastFn }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  useEffect(() => { loadProducts(); }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const [prodResp, catResp] = await Promise.all([
        fetch(`${API_BASE}/api/products/list`),
        fetch(`${API_BASE}/api/categories`),
      ]);
      const data = await prodResp.json();
      const cats = await catResp.json();
      const sorted = (Array.isArray(data) ? data : []).slice().sort((a: any, b: any) => (a.name || "").localeCompare(b.name || ""));
      setProducts(sorted);
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (e: any) { toast("Failed to load: " + e.message, "error"); }
    finally { setLoading(false); }
  };

  const getCategoryName = (id?: string) => {
    if (!id) return "Commercial Equipment";
    return categories.find((c: any) => c.id === id)?.name || "Commercial Equipment";
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter((p) => (p.name || "").toLowerCase().includes(q) || (p.model || "").toLowerCase().includes(q) || (p.id || "").toLowerCase().includes(q));
  }, [products, search]);

  const handleBatchDownload = async () => {
    if (products.length === 0) return;
    setBatchDownloading(true);
    setBatchProgress({ current: 0, total: products.length });
    try {
      const zip = new JSZip();
      const folder = zip.folder("vtse-catalogue");
      for (let i = 0; i < products.length; i++) {
        const p = products[i];
        setBatchProgress({ current: i + 1, total: products.length });
        try {
          const fullResp = await fetch(`${API_BASE}/api/products/${p.id}`);
          const full = await fullResp.json();
          const merged = { ...p, ...full };
          const slug = merged.slug || generateSlug(merged.name);
          const productImg = getProductImg(merged);
          const qrCanvas = await generateQRCanvasAsync(`${SITE_BASE}/m/${slug}`);
          const catName = getCategoryName(merged.subcategoryId);
          const canvas = await renderPosterCanvas(merged, slug, productImg, qrCanvas, catName);
          const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png", 0.95));
          if (blob) folder.file(`${slug}.png`, blob);
        } catch (e) { console.error(`Failed for ${p.id}:`, e); }
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url; a.download = `vtse-catalogue-${new Date().toISOString().split("T")[0]}.zip`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast(`Catalogue batch complete! ${products.length} pages`);
    } catch (e: any) { toast("Batch failed: " + e.message, "error"); }
    finally { setBatchDownloading(false); setBatchProgress({ current: 0, total: 0 }); }
  };

  if (loading) return <Spinner label="Loading machines..." />;
  if (selected) return <PosterModal product={selected} categories={categories} getCategoryName={getCategoryName} onClose={() => setSelected(null)} onToast={toast} />;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#071D49] flex items-center gap-2">
            <ImageIcon className="text-[#1266D5]" /> Product Catalogue
          </h2>
          <p className="text-sm text-slate-500">A4 portrait · Navy + Royal Blue industrial catalogue</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Search machines..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 w-56" />
          </div>
          <button onClick={loadProducts} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50">
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={handleBatchDownload} disabled={batchDownloading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#071D49] to-[#1266D5] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow disabled:opacity-50">
            {batchDownloading ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
            {batchDownloading ? `${batchProgress.current}/${batchProgress.total}` : "Download All (ZIP)"}
          </button>
        </div>
      </div>

      <div className="mb-4 p-4 rounded-xl bg-[#EAF3FF] border border-[#1266D5]/20">
        <div className="flex items-start gap-3">
          <ImageIcon className="text-[#1266D5] shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-slate-700">
            <p className="font-semibold text-[#071D49] mb-1">VTSE Product Catalogue — Master Theme</p>
            <ul className="space-y-0.5 text-xs text-slate-600">
              <li>• A4 portrait (210×297mm) · Navy #071D49 + Royal Blue #1266D5 + Light Blue #EAF3FF</li>
              <li>• Header → Title → Photo+Features → Details+Specs → QR → Curved Footer</li>
              <li>• One machine per page · Dynamic content · Hide empty fields</li>
              <li>• <strong>Download PNG</strong> / <strong>PDF</strong> / <strong>Batch ZIP</strong></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <p className="text-xs text-slate-500">Showing <strong>{filtered.length}</strong> of {products.length} machines</p>
          <p className="text-xs text-slate-400">Click any machine to generate catalogue page</p>
        </div>
        <div className="max-h-[calc(100vh-280px)] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wide">
                <th className="px-4 py-3 font-medium">Machine</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">Model</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-12 text-center text-slate-400">No machines match &quot;{search}&quot;</td></tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="border-t border-slate-100 hover:bg-[#EAF3FF]/50 cursor-pointer transition-colors" onClick={() => setSelected(p)}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 line-clamp-1">{p.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{p.id}</div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-slate-600 font-mono text-xs">{p.model || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#071D49] to-[#1266D5] text-white text-xs font-medium hover:shadow-lg transition-shadow"
                        onClick={(e) => { e.stopPropagation(); setSelected(p); }}>
                        <ImageIcon size={12} /> Create Page
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function getProductImg(p: Product): string | null {
  if (p.imageUrl) return `${API_BASE}${p.imageUrl}`;
  if (Array.isArray(p.images) && p.images.length > 0 && p.images[0]) return p.images[0];
  if (p.id) return `${API_BASE}/api/products/${p.id}/image`;
  return null;
}

function getTopSpecs(p: Product): [string, string][] {
  const specs = p.techSpecs || [];
  if (specs.length > 0) {
    return specs.slice(0, 6).map((s: any) => {
      if (Array.isArray(s)) return [s[0] || "", s[1] || ""];
      return [s.label || "", s.value || ""];
    }).filter(s => s[0] && s[1]);
  }
  const fallback: [string, string][] = [];
  if (p.capacity) fallback.push(["Capacity", p.capacity]);
  if (p.power) fallback.push(["Power", p.power]);
  if (p.warranty) fallback.push(["Warranty", p.warranty]);
  if (p.weight) fallback.push(["Weight", p.weight]);
  if (p.dimensions) fallback.push(["Dimensions", p.dimensions]);
  return fallback.slice(0, 6);
}

async function generateQRCanvasAsync(value: string, size = 500): Promise<HTMLCanvasElement> {
  const QRCode = (await import("qrcode.react")).QRCodeCanvas;
  const container = document.createElement("div");
  container.style.position = "absolute";
  container.style.left = "-9999px";
  document.body.appendChild(container);
  const root = (await import("react-dom/client")).createRoot(container);
  const React = await import("react");
  root.render(React.createElement(QRCode, { value, size, level: "H", marginSize: 4, includeMargin: true, fgColor: "#000000", bgColor: "#ffffff" }));
  await new Promise((r) => setTimeout(r, 300));
  const canvas = container.querySelector("canvas") as HTMLCanvasElement;
  document.body.removeChild(container);
  return canvas;
}

// ═══════════════════════════════════════════════════════════════
// Poster Modal
// ═══════════════════════════════════════════════════════════════

function PosterModal({ product, categories, getCategoryName, onClose, onToast }: {
  product: Product; categories: any[]; getCategoryName: (id?: string) => string; onClose: () => void; onToast: ToastFn;
}) {
  const qrRef = useRef<HTMLDivElement>(null);
  const [fullProduct, setFullProduct] = useState<Product>(product);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [qrCanvas, setQrCanvas] = useState<HTMLCanvasElement | null>(null);

  const slug = fullProduct.slug || generateSlug(fullProduct.name);
  const shortUrl = `${SITE_BASE}/m/${slug}`;
  const productImg = getProductImg(fullProduct);
  const categoryName = getCategoryName(fullProduct.subcategoryId);
  const topSpecs = useMemo(() => getTopSpecs(fullProduct), [fullProduct]);

  useEffect(() => {
    fetch(`${API_BASE}/api/products/${product.id}`)
      .then((r) => r.json())
      .then((data) => { setFullProduct({ ...product, ...data }); setLoadingDetails(false); })
      .catch(() => setLoadingDetails(false));
  }, [product.id]);

  useEffect(() => {
    if (loadingDetails) return;
    generateQRCanvasAsync(shortUrl, 500).then(setQrCanvas).catch(() => {});
  }, [loadingDetails, shortUrl]);

  const handleDownloadPNG = async () => {
    setDownloading(true);
    try {
      const canvas = await renderPosterCanvas(fullProduct, slug, imgError ? null : productImg, qrCanvas, categoryName, topSpecs);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `${slug}.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        onToast("Catalogue page PNG ready — A4 300 DPI");
      }, "image/png", 0.95);
    } catch (e: any) { onToast("Download failed: " + e.message, "error"); }
    finally { setDownloading(false); }
  };

  const handleDownloadPDF = async () => {
    setDownloadingPdf(true);
    try {
      const canvas = await renderPosterCanvas(fullProduct, slug, imgError ? null : productImg, qrCanvas, categoryName, topSpecs);
      const imgData = canvas.toDataURL("image/png", 0.95);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      pdf.addImage(imgData, "PNG", 0, 0, 210, 297, undefined, "FAST");
      pdf.save(`${slug}.pdf`);
      onToast("Catalogue page PDF ready — A4");
    } catch (e: any) { onToast("PDF failed: " + e.message, "error"); }
    finally { setDownloadingPdf(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#071D49] to-[#1266D5] flex items-center justify-center">
              <ImageIcon className="text-white" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#071D49]">Product Catalogue Page</h2>
              <p className="text-xs text-slate-500">A4 portrait · VTSE master theme</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><X size={18} /></button>
        </div>

        <div className="p-6 flex flex-col lg:flex-row gap-6">
          <div className="flex-1 flex items-start justify-center">
            <div className="w-full max-w-[400px]">
              <PosterPreview product={fullProduct} slug={slug} shortUrl={shortUrl} productImg={imgError ? null : productImg} loading={loadingDetails} qrRef={qrRef} categoryName={categoryName} topSpecs={topSpecs} />
            </div>
          </div>

          <div className="lg:w-72 flex flex-col gap-3">
            <div className="p-4 rounded-xl bg-[#EAF3FF] border border-[#1266D5]/20">
              <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Machine</p>
              <p className="font-semibold text-[#071D49] text-sm line-clamp-2">{fullProduct.name}</p>
              <p className="text-xs text-slate-500 font-mono mt-1">{fullProduct.model}</p>
              <div className="mt-2 pt-2 border-t border-[#1266D5]/20">
                <p className="text-xs text-slate-400 uppercase tracking-wide mb-0.5">Category</p>
                <p className="text-xs text-[#1266D5] font-semibold">{categoryName}</p>
              </div>
              <div className="mt-2 pt-2 border-t border-[#1266D5]/20">
                <p className="text-xs text-slate-400 uppercase tracking-wide mb-0.5">Short URL</p>
                <code className="text-xs text-[#1266D5] font-semibold">{shortUrl}</code>
              </div>
            </div>

            <button onClick={handleDownloadPNG} disabled={downloading || loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#071D49] to-[#1266D5] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow disabled:opacity-50">
              {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {downloading ? "Generating..." : "Download PNG (A4 300 DPI)"}
            </button>

            <button onClick={handleDownloadPDF} disabled={downloadingPdf || loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border-2 border-[#1266D5] text-[#1266D5] text-sm font-semibold hover:bg-[#EAF3FF] transition-colors disabled:opacity-50">
              {downloadingPdf ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              {downloadingPdf ? "Generating..." : "Download PDF (A4)"}
            </button>

            <div className="p-4 rounded-xl bg-[#EAF3FF] border border-[#1266D5]/20">
              <p className="text-xs font-semibold text-[#071D49] mb-2">Catalogue Layout:</p>
              <ul className="space-y-1 text-xs text-slate-600">
                <li>1. Header: Logo + Company + Category</li>
                <li>2. Product Title + accent line</li>
                <li>3. Photo (left) + Key Features (right)</li>
                <li>4. Description + Technical Specs</li>
                <li>5. QR: &quot;Scan for More Details&quot;</li>
                <li>6. Curved navy footer</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Poster Preview — WYSIWYG (A4 portrait)
// ═══════════════════════════════════════════════════════════════

function PosterPreview({ product, slug, shortUrl, productImg, loading, qrRef, categoryName, topSpecs }: {
  product: Product; slug: string; shortUrl: string; productImg: string | null;
  loading: boolean; qrRef: React.RefObject<HTMLDivElement>; categoryName: string; topSpecs: [string, string][];
}) {
  return (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200" style={{ aspectRatio: "210/297" }}>
      {/* ═══ 1. HEADER ═══ */}
      <div className="bg-white px-4 py-2.5 flex items-center justify-between">
        {/* Logo + company name (left) */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#071D49] to-[#1266D5] flex items-center justify-center shadow-sm">
            <span className="text-white font-bold text-[8px]">VTSE</span>
          </div>
          <div>
            <p className="text-[#071D49] text-[9px] font-bold leading-tight">Vishvakarma Techno</p>
            <p className="text-[#1266D5] text-[6px] leading-tight">Steel Equipment</p>
          </div>
        </div>
        {/* Category (right) */}
        <div className="text-right">
          <p className="text-[#1266D5] text-[6px] font-semibold uppercase tracking-wide">{categoryName}</p>
          <p className="text-slate-400 text-[5px]">ISO 9001:2015</p>
        </div>
      </div>
      {/* Royal blue divider */}
      <div className="h-0.5 bg-[#1266D5]"></div>

      {/* ═══ 2. PRODUCT TITLE ═══ */}
      <div className="px-4 py-2.5">
        <h3 className="text-[#071D49] text-sm font-bold leading-tight line-clamp-2">{product.name}</h3>
        {product.model && <p className="text-slate-400 text-[7px] font-mono mt-0.5">{product.model}</p>}
        {/* Blue accent line */}
        <div className="h-0.5 w-8 bg-[#1266D5] mt-1.5 rounded-full"></div>
      </div>

      {/* ═══ 3. PRODUCT AREA — Photo (left) + Key Features (right) ═══ */}
      <div className="flex gap-2 px-4" style={{ minHeight: "30%" }}>
        {/* Photo (left) */}
        <div className="w-1/2 bg-[#EAF3FF] rounded-lg overflow-hidden flex items-center justify-center p-2 shadow-sm">
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin text-[#1266D5]" />
          ) : productImg ? (
            <img src={productImg} alt={product.name} className="w-full h-full object-contain"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          ) : (
            <Package className="w-10 h-10 text-slate-300" />
          )}
        </div>
        {/* Key Features panel (right) */}
        <div className="w-1/2 bg-white rounded-lg border border-slate-200 p-2 shadow-sm">
          <p className="text-[#071D49] text-[7px] font-bold uppercase tracking-wide mb-1">Key Features</p>
          {product.keyFeatures && product.keyFeatures.length > 0 ? (
            <ul className="space-y-0.5">
              {product.keyFeatures.slice(0, 5).map((feat, i) => (
                <li key={i} className="flex items-start gap-1">
                  <span className="text-[#1266D5] text-[6px] mt-0.5">●</span>
                  <span className="text-slate-600 text-[6px] leading-tight line-clamp-2">{feat.substring(0, 60)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-400 text-[6px]">Features loading...</p>
          )}
        </div>
      </div>

      {/* ═══ 4. DETAILS AREA — Description + Tech Specs ═══ */}
      <div className="px-4 py-2 space-y-2">
        {/* Description panel */}
        <div className="bg-white rounded-lg border border-slate-200 p-2 shadow-sm">
          <p className="text-[#071D49] text-[7px] font-bold uppercase tracking-wide mb-1">Description</p>
          <p className="text-slate-600 text-[6px] leading-relaxed line-clamp-3">
            {product.shortDesc || product.fullDesc?.substring(0, 200) || "Premium commercial equipment by VTSE."}
          </p>
        </div>
        {/* Tech specs */}
        <div className="bg-white rounded-lg border border-slate-200 p-2 shadow-sm">
          <p className="text-[#071D49] text-[7px] font-bold uppercase tracking-wide mb-1">Technical Specifications</p>
          {topSpecs.length > 0 ? (
            <div className="space-y-0.5">
              {topSpecs.map((spec, i) => (
                <div key={i} className="flex justify-between text-[6px]">
                  <span className="text-slate-500 font-medium">{spec[0]}</span>
                  <span className="text-[#071D49] font-semibold text-right">{spec[1]}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-[6px]">Specifications loading...</p>
          )}
        </div>
      </div>

      {/* ═══ 5. QR AREA (bottom-right) ═══ */}
      <div className="px-4 py-2 flex justify-end">
        <div className="bg-white rounded-lg border-2 border-[#071D49] p-1.5 relative">
          {/* Royal blue corner accents */}
          <div className="absolute -top-0.5 -left-0.5 w-2 h-2 border-t-2 border-l-2 border-[#1266D5]"></div>
          <div className="absolute -top-0.5 -right-0.5 w-2 h-2 border-t-2 border-r-2 border-[#1266D5]"></div>
          <div className="absolute -bottom-0.5 -left-0.5 w-2 h-2 border-b-2 border-l-2 border-[#1266D5]"></div>
          <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 border-b-2 border-r-2 border-[#1266D5]"></div>
          <div className="text-center mb-1">
            <p className="text-[#071D49] text-[6px] font-bold uppercase tracking-wide">Scan for More Details</p>
          </div>
          <div className="bg-white p-1 flex justify-center" ref={qrRef}>
            <QRCodeCanvas value={shortUrl} size={60} level="H" marginSize={4} includeMargin={true} fgColor="#000000" bgColor="#ffffff" />
          </div>
        </div>
      </div>

      {/* ═══ 6. FOOTER — Navy curved with company name ═══ */}
      <div className="relative mt-auto" style={{ height: "60px" }}>
        {/* Curved navy background */}
        <svg className="absolute bottom-0 w-full" viewBox="0 0 400 60" preserveAspectRatio="none" style={{ height: "100%" }}>
          <path d="M0,20 Q100,0 200,15 T400,10 L400,60 L0,60 Z" fill="#071D49" />
          <path d="M0,30 Q100,10 200,25 T400,20 L400,60 L0,60 Z" fill="#1266D5" opacity="0.3" />
        </svg>
        {/* Company name centered */}
        <div className="absolute inset-0 flex items-center justify-center pb-1">
          <p className="text-white text-[7px] font-bold tracking-wide">Vishvakarma Techno Steel Equipment</p>
        </div>
        {/* Contact info below company name */}
        <div className="absolute bottom-1 left-0 right-0 flex justify-between px-4">
          <p className="text-white/70 text-[5px]">{PHONE_DISPLAY}</p>
          <p className="text-white/70 text-[5px]">vke-vidhi.com</p>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Render Poster to Canvas (A4 2480×3508 @ 300 DPI)
// ═══════════════════════════════════════════════════════════════

async function renderPosterCanvas(
  product: Product, slug: string, productImg: string | null,
  qrCanvas: HTMLCanvasElement | null, categoryName: string, topSpecs: [string, string][],
): Promise<HTMLCanvasElement> {
  const W = 2480;
  const H = 3508;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  const S = W / 210;

  // Background
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, W, H);

  // ═══ 1. HEADER ═══
  const headerH = 35 * S;
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, W, headerH);

  // VTSE logo (navy gradient)
  const logoSize = 18 * S;
  const logoX = 12 * S;
  const logoY = (headerH - logoSize) / 2;
  const logoGrad = ctx.createLinearGradient(logoX, logoY, logoX + logoSize, logoY + logoSize);
  logoGrad.addColorStop(0, NAVY);
  logoGrad.addColorStop(1, ROYAL_BLUE);
  ctx.fillStyle = logoGrad;
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(logoX, logoY, logoSize, logoSize, 3 * S);
  } else {
    ctx.rect(logoX, logoY, logoSize, logoSize);
  }
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("VTSE", logoX + logoSize / 2, logoY + logoSize / 2);

  // Company name
  ctx.fillStyle = NAVY;
  ctx.font = `bold ${9 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Vishvakarma Techno", logoX + logoSize + 5 * S, logoY + logoSize / 2 - 3 * S);
  ctx.fillStyle = ROYAL_BLUE;
  ctx.font = `${6 * S}px Arial, sans-serif`;
  ctx.fillText("Steel Equipment", logoX + logoSize + 5 * S, logoY + logoSize / 2 + 4 * S);

  // Category (right)
  ctx.fillStyle = ROYAL_BLUE;
  ctx.font = `bold ${6 * S}px Arial, sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText(categoryName.toUpperCase(), W - 12 * S, logoY + logoSize / 2 - 3 * S);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `${5 * S}px Arial, sans-serif`;
  ctx.fillText("ISO 9001:2015", W - 12 * S, logoY + logoSize / 2 + 4 * S);

  // Royal blue divider
  ctx.fillStyle = ROYAL_BLUE;
  ctx.fillRect(0, headerH, W, 1.5 * S);

  // ═══ 2. PRODUCT TITLE ═══
  const titleY = headerH + 1.5 * S;
  const titleH = 30 * S;
  ctx.fillStyle = WHITE;
  ctx.fillRect(0, titleY, W, titleH);

  ctx.fillStyle = NAVY;
  ctx.font = `bold ${14 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  // Wrap to 2 lines
  const nameMaxW = W - 24 * S;
  const words = product.name.split(" ");
  let line1 = "";
  let line2 = "";
  for (const w of words) {
    const test = line1 + (line1 ? " " : "") + w;
    if (ctx.measureText(test).width > nameMaxW) {
      if (!line2) line2 = w;
      else line2 += " " + w;
    } else { line1 = test; }
  }
  ctx.fillText(line1, 12 * S, titleY + 5 * S);
  if (line2) ctx.fillText(line2, 12 * S, titleY + 15 * S);

  if (product.model) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${7 * S}px Arial, sans-serif`;
    ctx.fillText(product.model, 12 * S, titleY + (line2 ? 25 : 18) * S);
  }

  // Blue accent line
  ctx.fillStyle = ROYAL_BLUE;
  ctx.fillRect(12 * S, titleY + titleH - 3 * S, 15 * S, 1.5 * S);

  // ═══ 3. PRODUCT AREA — Photo (left) + Key Features (right) ═══
  const prodY = titleY + titleH;
  const prodH = 80 * S;
  const padding = 12 * S;
  const cardW = (W - padding * 2 - padding) / 2;

  // Photo card (left)
  const photoCardX = padding;
  const photoCardY = prodY;
  ctx.fillStyle = LIGHT_BLUE;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(photoCardX, photoCardY, cardW, prodH, 3 * S);
    ctx.fill();
  } else {
    ctx.fillRect(photoCardX, photoCardY, cardW, prodH);
  }

  if (productImg) {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("img load"));
        img.src = productImg;
        setTimeout(() => reject(new Error("timeout")), 15000);
      });
      const maxW = cardW - 10 * S;
      const maxH = prodH - 10 * S;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, photoCardX + (cardW - dw) / 2, photoCardY + (prodH - dh) / 2, dw, dh);
    } catch {
      ctx.fillStyle = "#cbd5e0";
      ctx.font = `${8 * S}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Machine Photo", photoCardX + cardW / 2, photoCardY + prodH / 2);
    }
  } else {
    ctx.fillStyle = "#cbd5e0";
    ctx.font = `${8 * S}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Machine Photo", photoCardX + cardW / 2, photoCardY + prodH / 2);
  }

  // Key Features card (right)
  const featCardX = padding + cardW + padding;
  const featCardY = prodY;
  ctx.fillStyle = WHITE;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(featCardX, featCardY, cardW, prodH, 3 * S);
    ctx.fill();
  } else {
    ctx.fillRect(featCardX, featCardY, cardW, prodH);
  }
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 0.5 * S;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(featCardX, featCardY, cardW, prodH, 3 * S);
    ctx.stroke();
  }

  // "Key Features" heading
  ctx.fillStyle = NAVY;
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("KEY FEATURES", featCardX + 5 * S, featCardY + 4 * S);

  // Features list
  const features = (product.keyFeatures || []).slice(0, 5);
  features.forEach((feat, i) => {
    const y = featCardY + (12 + i * 12) * S;
    ctx.fillStyle = ROYAL_BLUE;
    ctx.font = `${5 * S}px Arial, sans-serif`;
    ctx.fillText("●", featCardX + 5 * S, y);
    ctx.fillStyle = "#475569";
    ctx.font = `${5.5 * S}px Arial, sans-serif`;
    const featText = feat.substring(0, 55);
    ctx.fillText(featText, featCardX + 9 * S, y);
  });

  if (features.length === 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${5 * S}px Arial, sans-serif`;
    ctx.fillText("No features listed", featCardX + 5 * S, featCardY + 15 * S);
  }

  // ═══ 4. DETAILS AREA — Description + Tech Specs ═══
  const detailsY = prodY + prodH + padding;
  const detailsW = W - padding * 2;

  // Description panel
  const descH = 35 * S;
  ctx.fillStyle = WHITE;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(padding, detailsY, detailsW, descH, 3 * S);
    ctx.fill();
  } else {
    ctx.fillRect(padding, detailsY, detailsW, descH);
  }
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 0.5 * S;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(padding, detailsY, detailsW, descH, 3 * S);
    ctx.stroke();
  }

  ctx.fillStyle = NAVY;
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("DESCRIPTION", padding + 5 * S, detailsY + 4 * S);

  ctx.fillStyle = "#475569";
  ctx.font = `${5.5 * S}px Arial, sans-serif`;
  const descText = (product.shortDesc || product.fullDesc || "Premium commercial equipment by VTSE.").substring(0, 250);
  // Wrap description
  const descMaxW = detailsW - 10 * S;
  const descWords = descText.split(" ");
  let descLine = "";
  let descY = detailsY + 12 * S;
  for (const w of descWords) {
    const test = descLine + (descLine ? " " : "") + w;
    if (ctx.measureText(test).width > descMaxW) {
      ctx.fillText(descLine, padding + 5 * S, descY);
      descLine = w;
      descY += 7 * S;
      if (descY > detailsY + descH - 5 * S) break;
    } else { descLine = test; }
  }
  if (descLine && descY <= detailsY + descH - 5 * S) ctx.fillText(descLine, padding + 5 * S, descY);

  // Tech specs panel
  const specsY = detailsY + descH + 5 * S;
  const specsH = 30 + topSpecs.length * 8 * S;
  ctx.fillStyle = WHITE;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(padding, specsY, detailsW, specsH, 3 * S);
    ctx.fill();
  } else {
    ctx.fillRect(padding, specsY, detailsW, specsH);
  }
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 0.5 * S;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(padding, specsY, detailsW, specsH, 3 * S);
    ctx.stroke();
  }

  ctx.fillStyle = NAVY;
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("TECHNICAL SPECIFICATIONS", padding + 5 * S, specsY + 4 * S);

  // Specs rows
  topSpecs.forEach((spec, i) => {
    const y = specsY + (12 + i * 7) * S;
    // Alternating row background
    if (i % 2 === 0) {
      ctx.fillStyle = LIGHT_BLUE;
      ctx.fillRect(padding + 3 * S, y - 1 * S, detailsW - 6 * S, 6 * S);
    }
    ctx.fillStyle = "#64748b";
    ctx.font = `${5.5 * S}px Arial, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(spec[0], padding + 5 * S, y);
    ctx.fillStyle = NAVY;
    ctx.font = `bold ${5.5 * S}px Arial, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText(spec[1], padding + detailsW - 5 * S, y);
  });

  // ═══ 5. QR AREA (bottom-right) ═══
  const qrSize = 40 * S;
  const qrBoxSize = qrSize + 20 * S;
  const qrX = W - qrBoxSize - padding;
  const qrY = specsY + specsH + 10 * S;

  // Navy border box
  ctx.fillStyle = WHITE;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 3 * S);
    ctx.fill();
  } else {
    ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
  }
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2 * S;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(qrX, qrY, qrBoxSize, qrBoxSize, 3 * S);
    ctx.stroke();
  }

  // Royal blue corner accents
  const cornerSize = 5 * S;
  ctx.strokeStyle = ROYAL_BLUE;
  ctx.lineWidth = 2.5 * S;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(qrX, qrY + cornerSize);
  ctx.lineTo(qrX, qrY);
  ctx.lineTo(qrX + cornerSize, qrY);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.moveTo(qrX + qrBoxSize - cornerSize, qrY);
  ctx.lineTo(qrX + qrBoxSize, qrY);
  ctx.lineTo(qrX + qrBoxSize, qrY + cornerSize);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(qrX, qrY + qrBoxSize - cornerSize);
  ctx.lineTo(qrX, qrY + qrBoxSize);
  ctx.lineTo(qrX + cornerSize, qrY + qrBoxSize);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(qrX + qrBoxSize - cornerSize, qrY + qrBoxSize);
  ctx.lineTo(qrX + qrBoxSize, qrY + qrBoxSize);
  ctx.lineTo(qrX + qrBoxSize, qrY + qrBoxSize - cornerSize);
  ctx.stroke();

  // "Scan for More Details" heading
  ctx.fillStyle = NAVY;
  ctx.font = `bold ${6 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("SCAN FOR MORE DETAILS", qrX + qrBoxSize / 2, qrY + 4 * S);

  // QR code
  if (qrCanvas) {
    ctx.drawImage(qrCanvas, qrX + (qrBoxSize - qrSize) / 2, qrY + 10 * S, qrSize, qrSize);
  }

  // ═══ 6. FOOTER — Navy curved with company name ═══
  const footerY = H - 50 * S;
  // Draw curved navy shape
  ctx.fillStyle = NAVY;
  ctx.beginPath();
  ctx.moveTo(0, footerY + 15 * S);
  ctx.quadraticCurveTo(W * 0.25, footerY - 5 * S, W * 0.5, footerY + 8 * S);
  ctx.quadraticCurveTo(W * 0.75, footerY + 18 * S, W, footerY + 5 * S);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Royal blue wave (semi-transparent)
  ctx.fillStyle = ROYAL_BLUE;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.moveTo(0, footerY + 25 * S);
  ctx.quadraticCurveTo(W * 0.25, footerY + 10 * S, W * 0.5, footerY + 20 * S);
  ctx.quadraticCurveTo(W * 0.75, footerY + 28 * S, W, footerY + 15 * S);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Company name centered
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${8 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Vishvakarma Techno Steel Equipment", W / 2, H - 25 * S);

  // Contact info
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = `${5 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(PHONE_DISPLAY, padding, H - 12 * S);
  ctx.textAlign = "right";
  ctx.fillText("vke-vidhi.com", W - padding, H - 12 * S);

  return canvas;
}
