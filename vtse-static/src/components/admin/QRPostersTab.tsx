"use client";

/**
 * QRPostersTab — Premium professional A4 QR poster generator.
 *
 * Size: 25cm × 16cm landscape (2953×1890 px @ 300 DPI)
 * Theme: Modern, high-professional, aesthetic, authentic
 * - Deep navy gradient + gold accents + clean white
 * - Glassmorphism touches, subtle shadows
 * - Premium typography hierarchy
 * - Layout: Product name → Photo → QR → Company branding → Footer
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

// Premium brand tokens
const NAVY = "#0A1F44";       // Deep navy
const NAVY_DARK = "#050E22";   // Darker navy for gradients
const GOLD = "#D4A857";        // Premium gold
const GOLD_LIGHT = "#E8C588";  // Light gold
const WHITE = "#FFFFFF";
const CREAM = "#FAF7F2";       // Warm cream

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const inputCls = "px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4A857]/30 focus:border-[#D4A857] transition-colors";
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

function generateSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim().slice(0, 80);
}

function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin text-[#D4A857]" />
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
            <ImageIcon className="text-[#D4A857]" /> QR Posters
          </h2>
          <p className="text-sm text-slate-500">Premium 25×16cm landscape posters — professional & aesthetic</p>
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4A857] to-[#B8902F] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow disabled:opacity-50">
            {batchDownloading ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
            {batchDownloading ? `${batchProgress.current}/${batchProgress.total}` : "Download All (ZIP)"}
          </button>
        </div>
      </div>

      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-[#D4A857]/10 to-[#0A1F44]/5 border border-[#D4A857]/20">
        <div className="flex items-start gap-3">
          <ImageIcon className="text-[#D4A857] shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-slate-700">
            <p className="font-semibold text-[#0A1F44] mb-1">Premium Poster Design</p>
            <ul className="space-y-0.5 text-xs text-slate-600">
              <li>• 25×16cm landscape format (print-ready @ 300 DPI)</li>
              <li>• Modern, professional, aesthetic design</li>
              <li>• Product name → Photo → QR code → Company branding → Contact</li>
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
                  <tr key={p.id} className="border-t border-slate-100 hover:bg-[#D4A857]/5 cursor-pointer transition-colors" onClick={() => setSelected(p)}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 line-clamp-1">{p.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{p.id}</div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-slate-600 font-mono text-xs">{p.model || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#D4A857] to-[#B8902F] text-white text-xs font-medium hover:shadow-lg transition-shadow"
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
        onToast("Premium poster PNG ready — downloaded (25×16cm 300 DPI)");
      }, "image/png", 0.95);
    } catch (e: any) { onToast("Download failed: " + e.message, "error"); }
    finally { setDownloading(false); }
  };

  const handleDownloadPDF = async () => {
    setDownloadingPdf(true);
    try {
      const canvas = await renderPosterCanvas(fullProduct, slug, imgError ? null : productImg, qrCanvas);
      const imgData = canvas.toDataURL("image/png", 0.95);
      // 25cm × 16cm in mm = 250mm × 160mm
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [250, 160] });
      pdf.addImage(imgData, "PNG", 0, 0, 250, 160, undefined, "FAST");
      pdf.save(`${slug}-poster.pdf`);
      onToast("Premium poster PDF ready — downloaded (25×16cm)");
    } catch (e: any) { onToast("PDF failed: " + e.message, "error"); }
    finally { setDownloadingPdf(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl max-w-6xl w-full max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4A857] to-[#B8902F] flex items-center justify-center">
              <ImageIcon className="text-white" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0A1F44]">Premium QR Poster</h2>
              <p className="text-xs text-slate-500">25×16cm landscape · Professional & aesthetic</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><X size={18} /></button>
        </div>

        <div className="p-6 flex flex-col lg:flex-row gap-6">
          <div className="flex-1 flex items-start justify-center">
            <div className="w-full">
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
                <code className="text-xs text-[#D4A857] font-semibold">{shortUrl}</code>
              </div>
            </div>

            <button onClick={handleDownloadPNG} disabled={downloading || loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#D4A857] to-[#B8902F] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow disabled:opacity-50">
              {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {downloading ? "Generating..." : "Download PNG (300 DPI)"}
            </button>

            <button onClick={handleDownloadPDF} disabled={downloadingPdf || loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border-2 border-[#D4A857] text-[#D4A857] text-sm font-semibold hover:bg-[#D4A857]/5 transition-colors disabled:opacity-50">
              {downloadingPdf ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
              {downloadingPdf ? "Generating..." : "Download PDF"}
            </button>

            <div className="p-4 rounded-xl bg-gradient-to-br from-[#0A1F44]/5 to-[#D4A857]/10 border border-[#D4A857]/20">
              <p className="text-xs font-semibold text-[#0A1F44] mb-2">Premium Design Features:</p>
              <ul className="space-y-1 text-xs text-slate-600">
                <li>✓ Deep navy + gold premium theme</li>
                <li>✓ Landscape 25×16cm format</li>
                <li>✓ Glassmorphism accents</li>
                <li>✓ Clean typography hierarchy</li>
                <li>✓ QR on white (scan guaranteed)</li>
                <li>✓ Subtle shadows & gradients</li>
                <li>✓ Professional footer branding</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Poster Preview — WYSIWYG (landscape 25:16 ratio)
// ═══════════════════════════════════════════════════════════════

function PosterPreview({ product, slug, shortUrl, productImg, loading, qrRef }: {
  product: Product; slug: string; shortUrl: string; productImg: string | null;
  loading: boolean; qrRef: React.RefObject<HTMLDivElement>;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200" style={{ aspectRatio: "25/16" }}>
      <div className="flex h-full">
        {/* LEFT — Navy gradient panel with product info */}
        <div className="w-[35%] bg-gradient-to-br from-[#0A1F44] to-[#050E22] p-4 flex flex-col justify-between relative overflow-hidden">
          {/* Decorative gold circle */}
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-[#D4A857]/10"></div>
          <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-[#D4A857]/5"></div>

          {/* Top — Company branding */}
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D4A857] to-[#B8902F] flex items-center justify-center">
                <span className="text-white font-bold text-[10px]">VTSE</span>
              </div>
              <div>
                <p className="text-white text-[10px] font-bold tracking-wide">VISHVAKARMA</p>
                <p className="text-[#D4A857] text-[6px]">Techno Steel Equipments</p>
              </div>
            </div>
            <div className="h-px bg-gradient-to-r from-[#D4A857] to-transparent"></div>
          </div>

          {/* Middle — Product name */}
          <div className="relative z-10 my-3">
            <p className="text-[#D4A857] text-[7px] font-bold uppercase tracking-widest mb-1">Premium Machine</p>
            <h3 className="text-white text-sm font-bold leading-tight line-clamp-3">{product.name}</h3>
            {product.model && <p className="text-[#D4A857] text-[8px] mt-1 font-mono opacity-80">{product.model}</p>}
          </div>

          {/* Bottom — QR code */}
          <div className="relative z-10">
            <p className="text-[#D4A857] text-[7px] font-bold uppercase tracking-widest mb-1.5">Scan for more details</p>
            <div className="bg-white p-1.5 rounded-lg shadow-lg inline-block" ref={qrRef}>
              <QRCodeCanvas value={shortUrl} size={70} level="H" marginSize={4} includeMargin={true} fgColor="#000000" bgColor="#ffffff" />
            </div>
          </div>
        </div>

        {/* RIGHT — Product photo area */}
        <div className="w-[65%] bg-gradient-to-br from-[#FAF7F2] to-white flex flex-col">
          {/* Top gold accent bar */}
          <div className="h-1 bg-gradient-to-r from-[#D4A857] via-[#E8C588] to-[#D4A857]"></div>

          {/* Product photo */}
          <div className="flex-1 flex items-center justify-center p-6 relative">
            {loading ? (
              <Loader2 className="w-8 h-8 animate-spin text-[#D4A857]" />
            ) : productImg ? (
              <img src={productImg} alt={product.name} className="max-w-full max-h-full object-contain drop-shadow-2xl"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
            ) : (
              <Package className="w-16 h-16 text-slate-300" />
            )}
          </div>

          {/* Bottom — Contact info bar */}
          <div className="bg-gradient-to-r from-[#0A1F44] to-[#050E22] px-4 py-2">
            <div className="flex items-center justify-between text-white">
              <div>
                <p className="text-[#D4A857] text-[6px] font-bold uppercase tracking-wide">Phone</p>
                <p className="text-[9px] font-bold">{PHONE_DISPLAY}</p>
              </div>
              <div className="text-center border-x border-white/20 px-3">
                <p className="text-[#D4A857] text-[6px] font-bold uppercase tracking-wide">Email</p>
                <p className="text-[7px]">{EMAIL}</p>
              </div>
              <div className="text-right">
                <p className="text-[#D4A857] text-[6px] font-bold uppercase tracking-wide">Website</p>
                <p className="text-[8px] text-[#D4A857] font-bold">vke-vidhi.com</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Render Poster to Canvas (25×16cm @ 300 DPI = 2953×1890 px)
// ═══════════════════════════════════════════════════════════════

async function renderPosterCanvas(
  product: Product, slug: string, productImg: string | null, qrCanvas: HTMLCanvasElement | null,
): Promise<HTMLCanvasElement> {
  // 25cm × 16cm @ 300 DPI
  const W = 2953;  // 25cm at 300 DPI
  const H = 1890;  // 16cm at 300 DPI
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  const S = W / 250; // scale factor (mm to px)

  // ─── Background (cream/white gradient) ───
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#FAF7F2");
  bgGrad.addColorStop(1, "#FFFFFF");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // ─── LEFT PANEL (navy gradient, 35% width) ───
  const leftW = W * 0.35;
  const leftGrad = ctx.createLinearGradient(0, 0, leftW, H);
  leftGrad.addColorStop(0, "#0A1F44");
  leftGrad.addColorStop(1, "#050E22");
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, leftW, H);

  // Decorative gold circles (subtle)
  ctx.fillStyle = "rgba(212, 168, 87, 0.08)";
  ctx.beginPath();
  ctx.arc(leftW - 30 * S, 40 * S, 60 * S, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(212, 168, 87, 0.05)";
  ctx.beginPath();
  ctx.arc(30 * S, H - 30 * S, 40 * S, 0, Math.PI * 2);
  ctx.fill();

  // ─── Company branding (top-left) ───
  const logoSize = 18 * S;
  const logoX = 12 * S;
  const logoY = 12 * S;

  // VTSE circle (gold gradient)
  const logoGrad = ctx.createRadialGradient(logoX + logoSize / 2, logoY + logoSize / 2, 0, logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2);
  logoGrad.addColorStop(0, "#E8C588");
  logoGrad.addColorStop(1, "#B8902F");
  ctx.fillStyle = logoGrad;
  ctx.beginPath();
  ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${8 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("VTSE", logoX + logoSize / 2, logoY + logoSize / 2);

  // Company name
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${10 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("VISHVAKARMA", logoX + logoSize + 5 * S, logoY + 2 * S);
  ctx.fillStyle = "#D4A857";
  ctx.font = `${5 * S}px Arial, sans-serif`;
  ctx.fillText("Techno Steel Equipments", logoX + logoSize + 5 * S, logoY + 12 * S);

  // Gold divider line
  const divGrad = ctx.createLinearGradient(12 * S, 0, leftW - 12 * S, 0);
  divGrad.addColorStop(0, "#D4A857");
  divGrad.addColorStop(1, "transparent");
  ctx.fillStyle = divGrad;
  ctx.fillRect(12 * S, 40 * S, leftW - 24 * S, 1 * S);

  // ─── Product name (middle-left) ───
  ctx.fillStyle = "#D4A857";
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("PREMIUM MACHINE", 12 * S, 50 * S);

  // Product name (white, large)
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${13 * S}px Arial, sans-serif`;
  // Wrap to 3 lines
  const nameMaxW = leftW - 24 * S;
  const words = product.name.split(" ");
  let line = "";
  let lineY = 60 * S;
  const lineH = 15 * S;
  let lineCount = 0;
  for (const w of words) {
    const test = line + (line ? " " : "") + w;
    if (ctx.measureText(test).width > nameMaxW && line) {
      ctx.fillText(line, 12 * S, lineY);
      line = w;
      lineY += lineH;
      lineCount++;
      if (lineCount >= 3) break;
    } else {
      line = test;
    }
  }
  if (line && lineCount < 3) ctx.fillText(line, 12 * S, lineY);

  // Model
  if (product.model) {
    ctx.fillStyle = "#D4A857";
    ctx.font = `${7 * S}px Arial, sans-serif`;
    ctx.fillText(product.model, 12 * S, lineY + lineH + 2 * S);
  }

  // ─── QR code (bottom-left) ───
  const qrLabelY = H - 55 * S;
  ctx.fillStyle = "#D4A857";
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("SCAN FOR MORE DETAILS", 12 * S, qrLabelY);

  const qrSize = 35 * S;
  const qrX = 12 * S;
  const qrY = qrLabelY + 8 * S;
  // White panel with shadow
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 8 * S;
  ctx.shadowOffsetY = 2 * S;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX, qrY, qrSize, qrSize);
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  if (qrCanvas) {
    ctx.drawImage(qrCanvas, qrX + 2 * S, qrY + 2 * S, qrSize - 4 * S, qrSize - 4 * S);
  }

  // ─── RIGHT PANEL (product photo + footer) ───
  const rightX = leftW;
  const rightW = W - leftW;

  // Top gold accent bar
  const accentGrad = ctx.createLinearGradient(rightX, 0, W, 0);
  accentGrad.addColorStop(0, "#D4A857");
  accentGrad.addColorStop(0.5, "#E8C588");
  accentGrad.addColorStop(1, "#D4A857");
  ctx.fillStyle = accentGrad;
  ctx.fillRect(rightX, 0, rightW, 3 * S);

  // Product photo area
  const photoY = 3 * S;
  const photoH = H - 3 * S - 20 * S; // minus footer height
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
      const maxW = rightW - 30 * S;
      const maxH = photoH - 20 * S;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = rightX + (rightW - dw) / 2;
      const dy = photoY + (photoH - dh) / 2;
      // Shadow
      ctx.shadowColor = "rgba(0,0,0,0.15)";
      ctx.shadowBlur = 15 * S;
      ctx.shadowOffsetY = 5 * S;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    } catch {
      ctx.fillStyle = "#cbd5e0";
      ctx.font = `${10 * S}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Machine Photo", rightX + rightW / 2, photoY + photoH / 2);
    }
  } else {
    ctx.fillStyle = "#cbd5e0";
    ctx.font = `${10 * S}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Machine Photo", rightX + rightW / 2, photoY + photoH / 2);
  }

  // ─── Footer (bottom-right, navy gradient) ───
  const footerY = H - 20 * S;
  const footerGrad = ctx.createLinearGradient(rightX, footerY, W, H);
  footerGrad.addColorStop(0, "#0A1F44");
  footerGrad.addColorStop(1, "#050E22");
  ctx.fillStyle = footerGrad;
  ctx.fillRect(rightX, footerY, rightW, 20 * S);

  // Phone
  ctx.fillStyle = "#D4A857";
  ctx.font = `bold ${5 * S}px Arial, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("PHONE", rightX + 8 * S, footerY + 3 * S);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${8 * S}px Arial, sans-serif`;
  ctx.fillText(PHONE_DISPLAY, rightX + 8 * S, footerY + 8 * S);

  // Email (center)
  ctx.fillStyle = "#D4A857";
  ctx.font = `bold ${5 * S}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("EMAIL", rightX + rightW * 0.5, footerY + 3 * S);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `${6 * S}px Arial, sans-serif`;
  ctx.fillText(EMAIL, rightX + rightW * 0.5, footerY + 8 * S);

  // Website (right)
  ctx.fillStyle = "#D4A857";
  ctx.font = `bold ${5 * S}px Arial, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText("WEBSITE", W - 8 * S, footerY + 3 * S);
  ctx.fillStyle = "#D4A857";
  ctx.font = `bold ${7 * S}px Arial, sans-serif`;
  ctx.fillText("vke-vidhi.com", W - 8 * S, footerY + 8 * S);

  return canvas;
}
