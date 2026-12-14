"use client";

/**
 * QRPostersTab — Premium VERTICAL portrait poster generator.
 *
 * High-professional, authentic, aesthetic design.
 * Portrait orientation (A4 ratio 210:297).
 *
 * Design philosophy:
 * - Clean vertical composition with clear visual hierarchy
 * - Premium deep navy + gold + warm white palette
 * - Professional typography with elegant spacing
 * - Subtle decorative elements (gold lines, geometric shapes)
 * - Product name → Photo → QR → Company branding → Contact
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
  capacity?: string;
  power?: string;
  warranty?: string;
  slug?: string;
  techSpecs?: [string, string][] | { label: string; value: string }[];
  keyFeatures?: string[];
  images?: string[];
  imageUrl?: string;
  [k: string]: any;
}

interface ToastFn {
  (msg: string, type?: "success" | "error"): void;
}

const SITE_BASE = "https://vke-vidhi.com";
const API_BASE = "https://vtse-api.vtse-rjt.workers.dev";
const PHONE_DISPLAY = "+91 99985 28142";
const EMAIL = "vtse.rjt@gmail.com";

// Premium palette — refined for authentic professional look
const NAVY = "#0A1F44";
const NAVY_DEEP = "#050E22";
const GOLD = "#C9A14A";       // Refined gold (less bright, more authentic)
const GOLD_LIGHT = "#E0C078";
const CREAM = "#FBF8F1";
const WHITE = "#FFFFFF";
const TEXT_DARK = "#1A1A2E";
const TEXT_MUTED = "#6B7280";

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const inputCls = "px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A14A]/30 focus:border-[#C9A14A] transition-colors";
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim().slice(0, 80);
}

function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin text-[#C9A14A]" />
      {label ? <p className="mt-3 text-sm">{label}</p> : null}
    </div>
  );
}

export default function QRPostersTab({ toast }: { toast: ToastFn }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  useEffect(() => { loadProducts(); }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/products/list`);
      const data = await resp.json();
      const sorted = (Array.isArray(data) ? data : []).slice().sort((a: any, b: any) => (a.name || "").localeCompare(b.name || ""));
      setProducts(sorted);
    } catch (e: any) { toast("Failed to load products: " + e.message, "error"); }
    finally { setLoading(false); }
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
      const folder = zip.folder("vtse-posters");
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
          const canvas = await renderPosterCanvas(merged, slug, productImg, qrCanvas);
          const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png", 0.95));
          if (blob) folder.file(`${slug}-poster.png`, blob);
        } catch (e) { console.error(`Failed for ${p.id}:`, e); }
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url; a.download = `vtse-posters-${new Date().toISOString().split("T")[0]}.zip`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast(`Batch complete! ${products.length} posters downloaded`);
    } catch (e: any) { toast("Batch failed: " + e.message, "error"); }
    finally { setBatchDownloading(false); setBatchProgress({ current: 0, total: 0 }); }
  };

  if (loading) return <Spinner label="Loading machines..." />;
  if (selected) return <PosterModal product={selected} onClose={() => setSelected(null)} onToast={toast} />;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0A1F44] flex items-center gap-2">
            <ImageIcon className="text-[#C9A14A]" /> QR Posters
          </h2>
          <p className="text-sm text-slate-500">Premium vertical posters — professional & authentic</p>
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C9A14A] to-[#A88638] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow disabled:opacity-50">
            {batchDownloading ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
            {batchDownloading ? `${batchProgress.current}/${batchProgress.total}` : "Download All (ZIP)"}
          </button>
        </div>
      </div>

      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-[#C9A14A]/10 to-[#0A1F44]/5 border border-[#C9A14A]/20">
        <div className="flex items-start gap-3">
          <ImageIcon className="text-[#C9A14A] shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-slate-700">
            <p className="font-semibold text-[#0A1F44] mb-1">Premium Vertical Poster</p>
            <ul className="space-y-0.5 text-xs text-slate-600">
              <li>• Vertical portrait format (A4 ratio)</li>
              <li>• High-professional, authentic, aesthetic design</li>
              <li>• Product name → Photo → QR → Company branding → Contact</li>
              <li>• <strong>Download PNG</strong> or <strong>PDF</strong> · <strong>Batch ZIP</strong> for all</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <p className="text-xs text-slate-500">Showing <strong>{filtered.length}</strong> of {products.length} machines</p>
          <p className="text-xs text-slate-400">Click any machine to generate poster</p>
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
                  <tr key={p.id} className="border-t border-slate-100 hover:bg-[#C9A14A]/5 cursor-pointer transition-colors" onClick={() => setSelected(p)}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 line-clamp-1">{p.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{p.id}</div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-slate-600 font-mono text-xs">{p.model || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#C9A14A] to-[#A88638] text-white text-xs font-medium hover:shadow-lg transition-shadow"
                        onClick={(e) => { e.stopPropagation(); setSelected(p); }}>
                        <ImageIcon size={12} /> Create Poster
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

function PosterModal({ product, onClose, onToast }: { product: Product; onClose: () => void; onToast: ToastFn }) {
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
      const canvas = await renderPosterCanvas(fullProduct, slug, imgError ? null : productImg, qrCanvas);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `${slug}-poster.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        onToast("Premium poster PNG ready — downloaded (A4 300 DPI)");
      }, "image/png", 0.95);
    } catch (e: any) { onToast("Download failed: " + e.message, "error"); }
    finally { setDownloading(false); }
  };

  const handleDownloadPDF = async () => {
    setDownloadingPdf(true);
    try {
      const canvas = await renderPosterCanvas(fullProduct, slug, imgError ? null : productImg, qrCanvas);
      const imgData = canvas.toDataURL("image/png", 0.95);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      pdf.addImage(imgData, "PNG", 0, 0, 210, 297, undefined, "FAST");
      pdf.save(`${slug}-poster.pdf`);
      onToast("Premium poster PDF ready — downloaded (A4)");
    } catch (e: any) { onToast("PDF failed: " + e.message, "error"); }
    finally { setDownloadingPdf(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A14A] to-[#A88638] flex items-center justify-center">
              <ImageIcon className="text-white" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0A1F44]">Premium QR Poster</h2>
              <p className="text-xs text-slate-500">Vertical portrait · Professional & authentic</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><X size={18} /></button>
        </div>

        <div className="p-6 flex flex-col lg:flex-row gap-6">
          <div className="flex-1 flex items-start justify-center">
            <div className="w-full max-w-[380px]">
              <PosterPreview product={fullProduct} slug={slug} shortUrl={shortUrl} productImg={imgError ? null : productImg} loading={loadingDetails} qrRef={qrRef} />
              {!productImg && !loadingDetails && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2">
                  <AlertCircle size={16} className="text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700">No product image found. Poster will show placeholder.</p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:w-72 flex flex-col gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Machine</p>
              <p className="font-semibold text-slate-800 text-sm line-clamp-2">{fullProduct.name}</p>
              <p className="text-xs text-slate-500 font-mono mt-1">{fullProduct.model}</p>
              <div className="mt-2 pt-2 border-t border-slate-200">
                <p className="text-xs text-slate-400 uppercase tracking-wide mb-0.5">Short URL</p>
                <code className="text-xs text-[#C9A14A] font-semibold">{shortUrl}</code>
              </div>
            </div>

            <button onClick={handleDownloadPNG} disabled={downloading || loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#C9A14A] to-[#A88638] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow disabled:opacity-50">
              {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {downloading ? "Generating..." : "Download PNG (A4 300 DPI)"}
            </button>

            <button onClick={handleDownloadPDF} disabled={downloadingPdf || loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border-2 border-[#C9A14A] text-[#C9A14A] text-sm font-semibold hover:bg-[#C9A14A]/5 transition-colors disabled:opacity-50">
              {downloadingPdf ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              {downloadingPdf ? "Generating..." : "Download PDF (A4)"}
            </button>

            <div className="p-4 rounded-xl bg-gradient-to-br from-[#0A1F44]/5 to-[#C9A14A]/10 border border-[#C9A14A]/20">
              <p className="text-xs font-semibold text-[#0A1F44] mb-2">Design Features:</p>
              <ul className="space-y-1 text-xs text-slate-600">
                <li>✓ Vertical portrait A4 format</li>
                <li>✓ Deep navy + authentic gold</li>
                <li>✓ Elegant typography hierarchy</li>
                <li>✓ Premium spacing & composition</li>
                <li>✓ QR on white (scan guaranteed)</li>
                <li>✓ Professional company branding</li>
                <li>✓ Subtle geometric accents</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Poster Preview — WYSIWYG (vertical A4 portrait)
// ═══════════════════════════════════════════════════════════════

function PosterPreview({ product, slug, shortUrl, productImg, loading, qrRef }: {
  product: Product; slug: string; shortUrl: string; productImg: string | null;
  loading: boolean; qrRef: React.RefObject<HTMLDivElement>;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200" style={{ aspectRatio: "210/297" }}>
      {/* ═══ TOP HEADER — Navy with gold accents ═══ */}
      <div className="bg-gradient-to-br from-[#0A1F44] to-[#050E22] px-5 py-4 relative overflow-hidden">
        {/* Decorative gold line top */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#C9A14A] to-transparent"></div>

        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#C9A14A] to-[#A88638] flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-[10px]">VTSE</span>
            </div>
            <div>
              <p className="text-white text-[11px] font-bold tracking-wide leading-tight">VISHVAKARMA</p>
              <p className="text-[#C9A14A] text-[6px] tracking-wide">Techno Steel Equipments</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[#C9A14A] text-[6px] font-semibold tracking-widest">ISO 9001:2015</p>
            <p className="text-white/50 text-[5px]">CERTIFIED</p>
          </div>
        </div>
      </div>

      {/* ═══ PRODUCT NAME SECTION ═══ */}
      <div className="bg-[#FBF8F1] px-5 py-3 text-center border-b border-[#C9A14A]/20">
        <p className="text-[#C9A14A] text-[7px] font-bold uppercase tracking-[0.2em] mb-1">Premium Machine</p>
        <h3 className="text-[#0A1F44] text-sm font-bold leading-tight line-clamp-2">{product.name}</h3>
        {product.model && <p className="text-[#6B7280] text-[7px] mt-1 font-mono">{product.model}</p>}
      </div>

      {/* ═══ PRODUCT PHOTO (center, large) ═══ */}
      <div className="bg-white flex items-center justify-center p-4" style={{ minHeight: "38%" }}>
        {loading ? (
          <Loader2 className="w-8 h-8 animate-spin text-[#C9A14A]" />
        ) : productImg ? (
          <img src={productImg} alt={product.name} className="max-w-full max-h-full object-contain"
            style={{ filter: "drop-shadow(0 4px 12px rgba(10,31,68,0.15))" }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
        ) : (
          <Package className="w-16 h-16 text-slate-300" />
        )}
      </div>

      {/* ═══ DECORATIVE GOLD DIVIDER ═══ */}
      <div className="flex items-center justify-center py-2 bg-white">
        <div className="h-px w-12 bg-[#C9A14A]"></div>
        <div className="w-1.5 h-1.5 rounded-full bg-[#C9A14A] mx-2"></div>
        <div className="h-px w-12 bg-[#C9A14A]"></div>
      </div>

      {/* ═══ QR CODE SECTION ═══ */}
      <div className="bg-gradient-to-br from-[#0A1F44] to-[#050E22] px-5 py-4 flex flex-col items-center">
        <p className="text-[#C9A14A] text-[8px] font-bold uppercase tracking-[0.2em] mb-2">Scan for more details</p>
        <div className="bg-white p-2 rounded-lg shadow-xl" ref={qrRef}>
          <QRCodeCanvas value={shortUrl} size={80} level="H" marginSize={4} includeMargin={true} fgColor="#000000" bgColor="#ffffff" />
        </div>
        <p className="text-white/60 text-[6px] mt-2 tracking-wide">Scan to view full product details</p>
      </div>

      {/* ═══ FOOTER — Contact info ═══ */}
      <div className="bg-[#050E22] px-4 py-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[#C9A14A] text-[5px] font-bold uppercase tracking-widest">Phone</p>
            <p className="text-white text-[8px] font-bold">{PHONE_DISPLAY}</p>
          </div>
          <div className="text-center border-x border-white/10 px-2">
            <p className="text-[#C9A14A] text-[5px] font-bold uppercase tracking-widest">Email</p>
            <p className="text-white/80 text-[6px]">{EMAIL}</p>
          </div>
          <div className="text-right">
            <p className="text-[#C9A14A] text-[5px] font-bold uppercase tracking-widest">Website</p>
            <p className="text-[#C9A14A] text-[7px] font-bold">vke-vidhi.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Render Poster to Canvas (A4 portrait 2480×3508 @ 300 DPI)
// ═══════════════════════════════════════════════════════════════

async function renderPosterCanvas(
  product: Product, slug: string, productImg: string | null, qrCanvas: HTMLCanvasElement | null,
): Promise<HTMLCanvasElement> {
  const W = 2480;  // A4 width @ 300 DPI
  const H = 3508;  // A4 height @ 300 DPI
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  const S = W / 210; // mm to px scale

  // ─── Background (white) ───
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  // ═══ 1. TOP HEADER (navy gradient) ═══
  const headerH = 55 * S;
  const headerGrad = ctx.createLinearGradient(0, 0, W, headerH);
  headerGrad.addColorStop(0, "#0A1F44");
  headerGrad.addColorStop(1, "#050E22");
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, headerH);

  // Gold accent line at top
  const topLineGrad = ctx.createLinearGradient(0, 0, W, 0);
  topLineGrad.addColorStop(0, "transparent");
  topLineGrad.addColorStop(0.5, "#C9A14A");
  topLineGrad.addColorStop(1, "transparent");
  ctx.fillStyle = topLineGrad;
  ctx.fillRect(0, 0, W, 1.5 * S);

  // VTSE logo (gold gradient circle)
  const logoSize = 22 * S;
  const logoX = 15 * S;
  const logoY = (headerH - logoSize) / 2;
  const logoGrad = ctx.createRadialGradient(
    logoX + logoSize / 2, logoY + logoSize / 2, 0,
    logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2
  );
  logoGrad.addColorStop(0, "#E0C078");
  logoGrad.addColorStop(1, "#A88638");
  ctx.fillStyle = logoGrad;
  ctx.beginPath();
  ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${9 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("VTSE", logoX + logoSize / 2, logoY + logoSize / 2);

  // Company name
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${11 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("VISHVAKARMA", logoX + logoSize + 6 * S, logoY + logoSize / 2 - 4 * S);
  ctx.fillStyle = "#C9A14A";
  ctx.font = `${6 * S}px Arial, sans-serif`;
  ctx.fillText("Techno Steel Equipments", logoX + logoSize + 6 * S, logoY + logoSize / 2 + 5 * S);

  // ISO text (right)
  ctx.fillStyle = "#C9A14A";
  ctx.font = `bold ${6 * S}px Arial, sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText("ISO 9001:2015", W - 15 * S, logoY + logoSize / 2 - 4 * S);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = `${5 * S}px Arial, sans-serif`;
  ctx.fillText("CERTIFIED", W - 15 * S, logoY + logoSize / 2 + 5 * S);

  // ═══ 2. PRODUCT NAME SECTION (cream background) ═══
  const nameY = headerH;
  const nameH = 50 * S;
  ctx.fillStyle = "#FBF8F1";
  ctx.fillRect(0, nameY, W, nameH);

  // Bottom border (gold)
  ctx.fillStyle = "rgba(201, 161, 74, 0.2)";
  ctx.fillRect(0, nameY + nameH - 1, W, 1);

  // "PREMIUM MACHINE" label
  ctx.fillStyle = "#C9A14A";
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PREMIUM MACHINE", W / 2, nameY + 12 * S);

  // Product name (wrapped, centered)
  ctx.fillStyle = "#0A1F44";
  ctx.font = `bold ${14 * S}px Arial, sans-serif`;
  const nameMaxW = W - 30 * S;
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
  if (line2) {
    ctx.fillText(line1, W / 2, nameY + 26 * S);
    ctx.fillText(line2, W / 2, nameY + 36 * S);
  } else {
    ctx.fillText(line1, W / 2, nameY + 30 * S);
  }

  // Model
  if (product.model) {
    ctx.fillStyle = "#6B7280";
    ctx.font = `${7 * S}px Arial, sans-serif`;
    ctx.fillText(product.model, W / 2, nameY + 44 * S);
  }

  // ═══ 3. PRODUCT PHOTO (center, large) ═══
  const photoY = nameY + nameH;
  const photoH = 120 * S;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, photoY, W, photoH);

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
      const maxW = W - 50 * S;
      const maxH = photoH - 20 * S;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (W - dw) / 2;
      const dy = photoY + (photoH - dh) / 2;
      // Drop shadow
      ctx.shadowColor = "rgba(10, 31, 68, 0.15)";
      ctx.shadowBlur = 12 * S;
      ctx.shadowOffsetY = 4 * S;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    } catch {
      ctx.fillStyle = "#cbd5e0";
      ctx.font = `${12 * S}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Machine Photo", W / 2, photoY + photoH / 2);
    }
  } else {
    ctx.fillStyle = "#cbd5e0";
    ctx.font = `${12 * S}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Machine Photo", W / 2, photoY + photoH / 2);
  }

  // ═══ 4. DECORATIVE GOLD DIVIDER ═══
  const divY = photoY + photoH;
  const divH = 15 * S;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, divY, W, divH);

  // Gold line with center dot
  const lineY = divY + divH / 2;
  ctx.fillStyle = "#C9A14A";
  ctx.fillRect(W / 2 - 30 * S, lineY - 0.5 * S, 25 * S, 1 * S);
  ctx.fillRect(W / 2 + 5 * S, lineY - 0.5 * S, 25 * S, 1 * S);
  ctx.beginPath();
  ctx.arc(W / 2, lineY, 2 * S, 0, Math.PI * 2);
  ctx.fill();

  // ═══ 5. QR CODE SECTION (navy gradient) ═══
  const qrY = divY + divH;
  const qrH = 80 * S;
  const qrGrad = ctx.createLinearGradient(0, qrY, W, qrY + qrH);
  qrGrad.addColorStop(0, "#0A1F44");
  qrGrad.addColorStop(1, "#050E22");
  ctx.fillStyle = qrGrad;
  ctx.fillRect(0, qrY, W, qrH);

  // "SCAN FOR MORE DETAILS" text
  ctx.fillStyle = "#C9A14A";
  ctx.font = `bold ${9 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("SCAN FOR MORE DETAILS", W / 2, qrY + 8 * S);

  // QR code on white panel with shadow
  const qrSize = 42 * S;
  const qrX = (W - qrSize) / 2;
  const qrYPos = qrY + 20 * S;
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 8 * S;
  ctx.shadowOffsetY = 3 * S;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX, qrYPos, qrSize, qrSize);
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  if (qrCanvas) {
    ctx.drawImage(qrCanvas, qrX + 3 * S, qrYPos + 3 * S, qrSize - 6 * S, qrSize - 6 * S);
  }

  // Subtext
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = `${6 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("Scan to view full product details", W / 2, qrYPos + qrSize + 5 * S);

  // ═══ 6. FOOTER (dark navy) ═══
  const footerY = qrY + qrH;
  ctx.fillStyle = "#050E22";
  ctx.fillRect(0, footerY, W, H - footerY);

  // Phone
  ctx.fillStyle = "#C9A14A";
  ctx.font = `bold ${5 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("PHONE", 15 * S, footerY + 6 * S);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${9 * S}px Arial, sans-serif`;
  ctx.fillText(PHONE_DISPLAY, 15 * S, footerY + 12 * S);

  // Email (center)
  ctx.fillStyle = "#C9A14A";
  ctx.font = `bold ${5 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("EMAIL", W / 2, footerY + 6 * S);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = `${7 * S}px Arial, sans-serif`;
  ctx.fillText(EMAIL, W / 2, footerY + 12 * S);

  // Website (right)
  ctx.fillStyle = "#C9A14A";
  ctx.font = `bold ${5 * S}px Arial, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText("WEBSITE", W - 15 * S, footerY + 6 * S);
  ctx.fillStyle = "#C9A14A";
  ctx.font = `bold ${8 * S}px Arial, sans-serif`;
  ctx.fillText("vke-vidhi.com", W - 15 * S, footerY + 12 * S);

  return canvas;
}
