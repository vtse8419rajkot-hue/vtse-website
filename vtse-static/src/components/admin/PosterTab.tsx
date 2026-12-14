"use client";

/**
 * PosterTab — Admin tab for generating downloadable product posters.
 *
 * Features:
 *  - Search all 400+ products
 *  - Click any product to generate a full poster
 *  - Poster includes: product image, name, model, key specs,
 *    QR code ("Scan for more details"), contact number, VTSE branding
 *  - Download poster as high-res PNG (1200×1600 for print)
 *  - Print poster directly
 *  - Matches VTSE theme (deep teal #0F2B23 + #0d6b6b + gold #E6A23C)
 */

import { useEffect, useState, useRef, useMemo } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Search, Download, Printer, X, Loader2, RefreshCw, Image as ImageIcon,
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

const SITE_BASE = "https://www.vke-vidhi.com";
const API_BASE = "https://vtse-api.vtse-rjt.workers.dev";
const PHONE = "+91 99985 28142";
const WHATSAPP = "919998528142";

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const inputCls =
    "px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d6b6b]/30 focus:border-[#0d6b6b] transition-colors";
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <Loader2 className="w-8 h-8 animate-spin text-[#0d6b6b]" />
      {label ? <p className="mt-3 text-sm">{label}</p> : null}
    </div>
  );
}

export default function PosterTab({ toast }: { toast: ToastFn }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/products/list`);
      const data = await resp.json();
      const sorted = (Array.isArray(data) ? data : []).slice().sort((a: any, b: any) =>
        (a.name || "").localeCompare(b.name || ""),
      );
      setProducts(sorted);
    } catch (e: any) {
      toast("Failed to load products: " + e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.model || "").toLowerCase().includes(q) ||
        (p.id || "").toLowerCase().includes(q),
    );
  }, [products, search]);

  if (loading) return <Spinner label="Loading products..." />;

  // ─── Poster Preview Modal ───
  if (selected) {
    return (
      <PosterPreviewModal
        product={selected}
        onClose={() => setSelected(null)}
        onToast={toast}
      />
    );
  }

  // ─── Product List ───
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23] flex items-center gap-2">
            <ImageIcon className="text-[#0d6b6b]" /> Product Posters
          </h2>
          <p className="text-sm text-slate-500">
            Generate downloadable posters with product image, details, QR code & contact info.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-56"
            />
          </div>
          <button
            onClick={loadProducts}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-[#0d6b6b]/10 to-[#E6A23C]/10 border border-[#0d6b6b]/20">
        <div className="flex items-start gap-3">
          <ImageIcon className="text-[#0d6b6b] shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-slate-700">
            <p className="font-semibold text-[#0F2B23] mb-1">How it works</p>
            <ul className="space-y-0.5 text-xs text-slate-600">
              <li>• Click any product to generate a full poster</li>
              <li>• Poster includes: product image, name, model, key specs, QR code, contact number</li>
              <li>• <strong>Download</strong> as high-res PNG (1200×1600) for print or social media</li>
              <li>• <strong>Print</strong> directly for physical display</li>
              <li>• QR code encodes the product URL — scan to view full details online</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Product grid */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Showing <strong>{filtered.length}</strong> of {products.length} products
          </p>
          <p className="text-xs text-slate-400">Click any product to generate poster</p>
        </div>
        <div className="max-h-[calc(100vh-280px)] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wide">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">Model</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Capacity</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-slate-400">
                    No products match &quot;{search}&quot;
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="border-t border-slate-100 hover:bg-[#0d6b6b]/5 cursor-pointer transition-colors"
                    onClick={() => setSelected(p)}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800 line-clamp-1">{p.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{p.id}</div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-slate-600 font-mono text-xs">
                      {p.model || "—"}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-slate-600 text-xs">
                      {p.capacity || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white text-xs font-medium hover:shadow-lg transition-shadow"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(p);
                        }}
                      >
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
// Poster Preview Modal — renders the poster + download / print
// ═══════════════════════════════════════════════════════════════

function PosterPreviewModal({
  product,
  onClose,
  onToast,
}: {
  product: Product;
  onClose: () => void;
  onToast: ToastFn;
}) {
  const posterRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLDivElement>(null);
  const [fullProduct, setFullProduct] = useState<Product>(product);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Fetch full product details (tech specs, features, etc.)
  useEffect(() => {
    fetch(`${API_BASE}/api/products/${product.id}`)
      .then((r) => r.json())
      .then((data) => {
        setFullProduct({ ...product, ...data });
        setLoadingDetails(false);
      })
      .catch(() => setLoadingDetails(false));
  }, [product.id]);

  const productUrl = `${SITE_BASE}/product/${product.id}`;
  const productImg = fullProduct.imageUrl
    ? `${API_BASE}${fullProduct.imageUrl}`
    : (Array.isArray(fullProduct.images) && fullProduct.images.length > 0 && fullProduct.images[0]
      ? fullProduct.images[0]
      : `${API_BASE}/api/products/${product.id}/image`);

  // Get top 5 tech specs for the poster
  const topSpecs: [string, string][] = useMemo(() => {
    const specs = fullProduct.techSpecs || [];
    if (specs.length === 0) {
      // Fallback to basic fields
      const fallback: [string, string][] = [];
      if (fullProduct.capacity) fallback.push(["Capacity", fullProduct.capacity]);
      if (fullProduct.power) fallback.push(["Power", fullProduct.power]);
      if (fullProduct.warranty) fallback.push(["Warranty", fullProduct.warranty]);
      if (fullProduct.weight) fallback.push(["Weight", fullProduct.weight]);
      if (fullProduct.dimensions) fallback.push(["Dimensions", fullProduct.dimensions]);
      return fallback.slice(0, 5);
    }
    return specs.slice(0, 5).map((s: any) => {
      if (Array.isArray(s)) return [s[0] || "", s[1] || ""];
      return [s.label || "", s.value || ""];
    });
  }, [fullProduct]);

  // Download poster as high-res PNG using canvas
  const downloadPoster = async () => {
    setDownloading(true);
    try {
      // Get the QR canvas from the preview
      const qrCanvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
      const canvas = await renderPosterCanvas(fullProduct, productUrl, productImg, topSpecs, qrCanvas);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Poster-${(fullProduct.model || fullProduct.id).replace(/[^a-zA-Z0-9]/g, "_")}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        onToast("Poster downloaded (1200×1600)");
      }, "image/png", 1.0);
    } catch (e: any) {
      onToast("Download failed: " + e.message, "error");
    } finally {
      setDownloading(false);
    }
  };

  // Print poster
  const printPoster = async () => {
    try {
      const qrCanvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
      const canvas = await renderPosterCanvas(fullProduct, productUrl, productImg, topSpecs, qrCanvas);
      const dataUrl = canvas.toDataURL("image/png");

      const printWindow = window.open("", "_blank", "width=800,height=1000");
      if (!printWindow) {
        onToast("Pop-up blocked. Please allow pop-ups to print.", "error");
        return;
      }

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Poster — ${fullProduct.name}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { background: #f0f0f0; display: flex; justify-content: center; padding: 20px; }
            img { max-width: 100%; height: auto; box-shadow: 0 4px 20px rgba(0,0,0,0.15); }
            @media print { body { background: white; padding: 0; } img { box-shadow: none; } }
          </style>
        </head>
        <body>
          <img src="${dataUrl}" alt="Product Poster" />
          <script>window.onload = function() { window.print(); };</script>
        </body>
        </html>
      `);
      printWindow.document.close();
    } catch (e: any) {
      onToast("Print failed: " + e.message, "error");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full max-h-[95vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0d6b6b]/10 flex items-center justify-center">
              <ImageIcon className="text-[#0d6b6b]" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F2B23]">Product Poster</h2>
              <p className="text-xs text-slate-500">Ready to download · Print-ready · QR included</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Body — poster preview + actions */}
        <div className="p-6 flex flex-col lg:flex-row gap-6">
          {/* Poster Preview (scaled down) */}
          <div className="flex-1 flex items-start justify-center">
            <div
              ref={posterRef}
              className="relative"
              style={{ width: "100%", maxWidth: "400px" }}
            >
              <PosterPreview
                product={fullProduct}
                productUrl={productUrl}
                productImg={imgError ? null : productImg}
                topSpecs={topSpecs}
                loading={loadingDetails}
                qrRef={qrRef}
              />
            </div>
          </div>

          {/* Action panel */}
          <div className="lg:w-72 flex flex-col gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Product</p>
              <p className="font-semibold text-slate-800 text-sm line-clamp-2">{fullProduct.name}</p>
              <p className="text-xs text-slate-500 font-mono mt-1">{fullProduct.model}</p>
            </div>

            <button
              onClick={downloadPoster}
              disabled={downloading || loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow disabled:opacity-50"
            >
              {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {downloading ? "Generating..." : "Download Poster PNG"}
            </button>

            <button
              onClick={printPoster}
              disabled={loadingDetails}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border-2 border-[#0d6b6b] text-[#0d6b6b] text-sm font-semibold hover:bg-[#0d6b6b]/5 transition-colors disabled:opacity-50"
            >
              <Printer size={16} /> Print Poster
            </button>

            <div className="p-4 rounded-xl bg-[#E6A23C]/10 border border-[#E6A23C]/20">
              <p className="text-xs font-semibold text-[#0F2B23] mb-2">Poster includes:</p>
              <ul className="space-y-1 text-xs text-slate-600">
                <li>✓ Product image (high quality)</li>
                <li>✓ Product name & model</li>
                <li>✓ Top 5 technical specifications</li>
                <li>✓ QR code (scan for more details)</li>
                <li>✓ Contact number & WhatsApp</li>
                <li>✓ VTSE branding & website</li>
                <li>✓ High-res 1200×1600 (print ready)</li>
              </ul>
            </div>

            <p className="text-[11px] text-slate-400 text-center">
              Poster is generated locally in your browser. No data sent to server.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Poster Preview Component (visual preview in modal)
// ═══════════════════════════════════════════════════════════════

function PosterPreview({
  product,
  productUrl,
  productImg,
  topSpecs,
  loading,
  qrRef,
}: {
  product: Product;
  productUrl: string;
  productImg: string | null;
  topSpecs: [string, string][];
  loading: boolean;
  qrRef: React.RefObject<HTMLDivElement>;
}) {
  return (
    <div
      className="bg-white rounded-2xl shadow-2xl overflow-hidden border-2 border-slate-200"
      style={{ aspectRatio: "3/4" }}
    >
      {/* Top banner — VTSE branding */}
      <div className="bg-gradient-to-r from-[#0F2B23] to-[#0d6b6b] px-4 py-3 flex items-center justify-between">
        <div className="text-white">
          <p className="font-bold text-sm tracking-wide">VTSE</p>
          <p className="text-[8px] text-teal-100 leading-tight">Vishvakarma Techno<br/>Steel Equipments</p>
        </div>
        <div className="text-right">
          <p className="text-[8px] text-amber-300 font-semibold uppercase tracking-wide">ISO 9001:2015</p>
          <p className="text-[8px] text-teal-100">Made in India</p>
        </div>
      </div>

      {/* Product image */}
      <div className="relative bg-slate-100" style={{ height: "38%" }}>
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-[#0d6b6b]" />
          </div>
        ) : productImg ? (
          <img
            src={productImg}
            alt={product.name}
            className="w-full h-full object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-slate-300">
            <ImageIcon size={48} />
          </div>
        )}
        {product.badge && product.badge !== "None" && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[8px] font-bold uppercase">
            {product.badge}
          </span>
        )}
      </div>

      {/* Product name + model */}
      <div className="px-4 py-2 bg-white border-b border-slate-100">
        <h3 className="font-bold text-xs sm:text-sm leading-tight line-clamp-2" style={{ color: "#0F2B23" }}>
          {product.name}
        </h3>
        <p className="text-[10px] text-slate-500 font-mono mt-0.5">Model: {product.model || "—"}</p>
      </div>

      {/* Key specs */}
      <div className="px-4 py-2 bg-slate-50">
        <p className="text-[8px] font-bold text-[#0d6b6b] uppercase tracking-wide mb-1">Key Specifications</p>
        {topSpecs.length > 0 ? (
          <div className="space-y-0.5">
            {topSpecs.map((spec, i) => (
              <div key={i} className="flex justify-between text-[9px]">
                <span className="text-slate-500 font-medium">{spec[0]}:</span>
                <span className="text-slate-700 font-semibold text-right">{spec[1]}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[9px] text-slate-400">Specifications loading...</p>
        )}
      </div>

      {/* QR code + "Scan for more details" */}
      <div className="px-4 py-2 flex items-center gap-3 bg-white">
        <div ref={qrRef} className="shrink-0">
          <QRCodeCanvas
            value={productUrl}
            size={70}
            level="H"
            marginSize={1}
            includeMargin={true}
            fgColor="#0F2B23"
            bgColor="#ffffff"
          />
        </div>
        <div className="flex-1">
          <p className="text-[10px] font-bold text-[#0F2B23]">Scan for more details</p>
          <p className="text-[8px] text-slate-500 mt-0.5">Scan QR code to view full product details, images, and specifications online.</p>
        </div>
      </div>

      {/* Contact footer */}
      <div className="bg-gradient-to-r from-[#E6A23C] to-[#F9A825] px-4 py-2 mt-auto">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[8px] text-white/80 font-medium uppercase tracking-wide">Call / WhatsApp</p>
            <p className="text-[11px] text-white font-bold">{PHONE}</p>
          </div>
          <div className="text-right">
            <p className="text-[8px] text-white/80 font-medium">Visit</p>
            <p className="text-[9px] text-white font-semibold">www.vke-vidhi.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Render Poster to Canvas (high-res 1200×1600 for download)
// ═══════════════════════════════════════════════════════════════

async function renderPosterCanvas(
  product: Product,
  productUrl: string,
  productImg: string | null,
  topSpecs: [string, string][],
  qrCanvas: HTMLCanvasElement | null,
): Promise<HTMLCanvasElement> {
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  // ─── Background ───
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // ─── Top banner (deep teal gradient) ───
  const topGrad = ctx.createLinearGradient(0, 0, W, 0);
  topGrad.addColorStop(0, "#0F2B23");
  topGrad.addColorStop(1, "#0d6b6b");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 130);

  // VTSE text (left)
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 42px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("VTSE", 50, 50);

  ctx.font = "16px Arial, sans-serif";
  ctx.fillStyle = "#a7e0e0";
  ctx.fillText("Vishvakarma Techno Steel Equipments", 50, 85);

  // ISO badge (right)
  ctx.fillStyle = "#E6A23C";
  ctx.font = "bold 16px Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("ISO 9001:2015", W - 50, 50);
  ctx.fillStyle = "#a7e0e0";
  ctx.font = "14px Arial, sans-serif";
  ctx.fillText("Made in India", W - 50, 80);

  // ─── Product image area ───
  const imgY = 130;
  const imgH = 520;
  ctx.fillStyle = "#f8f9fa";
  ctx.fillRect(0, imgY, W, imgH);

  // Load and draw product image
  if (productImg) {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("img load"));
        img.src = productImg;
        setTimeout(() => reject(new Error("timeout")), 10000);
      });

      // Draw image centered, contain within area
      const maxW = W - 100;
      const maxH = imgH - 40;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (W - dw) / 2;
      const dy = imgY + (imgH - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } catch {
      // Draw placeholder
      ctx.fillStyle = "#cbd5e0";
      ctx.font = "24px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Product Image", W / 2, imgY + imgH / 2);
    }
  }

  // Badge (if any)
  if (product.badge && product.badge !== "None") {
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(40, imgY + 20, 160, 40);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(product.badge.toUpperCase(), 120, imgY + 40);
  }

  // ─── Product name + model ───
  const nameY = imgY + imgH + 20;
  ctx.fillStyle = "#0F2B23";
  ctx.font = "bold 32px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // Wrap product name
  const nameMaxW = W - 100;
  const nameWords = product.name.split(" ");
  let nameLine = "";
  let nameLineY = nameY;
  const nameLineHeight = 38;
  for (const word of nameWords) {
    const testLine = nameLine + (nameLine ? " " : "") + word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > nameMaxW && nameLine) {
      ctx.fillText(nameLine, 50, nameLineY);
      nameLine = word;
      nameLineY += nameLineHeight;
      if (nameLineY > nameY + nameLineHeight * 2) break; // max 2 lines
    } else {
      nameLine = testLine;
    }
  }
  if (nameLine) ctx.fillText(nameLine, 50, nameLineY);

  // Model
  ctx.fillStyle = "#64748b";
  ctx.font = "18px Arial, sans-serif";
  ctx.fillText(`Model: ${product.model || "—"}`, 50, nameLineY + nameLineHeight + 10);

  // ─── Key Specifications ───
  const specsY = nameLineY + nameLineHeight + 50;
  const specsBoxH = 30 + topSpecs.length * 32 + 20;
  ctx.fillStyle = "#f0f9f8";
  ctx.fillRect(0, specsY, W, specsBoxH);

  ctx.fillStyle = "#0d6b6b";
  ctx.font = "bold 18px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("KEY SPECIFICATIONS", 50, specsY + 15);

  ctx.font = "16px Arial, sans-serif";
  topSpecs.forEach((spec, i) => {
    const y = specsY + 50 + i * 32;
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "left";
    ctx.fillText(`${spec[0]}:`, 50, y);
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 16px Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(spec[1], W - 50, y);
    ctx.font = "16px Arial, sans-serif";
  });

  // ─── QR Code + "Scan for more details" ───
  const qrY = specsY + specsBoxH + 30;
  const qrSize = 160;

  if (qrCanvas) {
    // QR background (white with border)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(50, qrY, qrSize + 20, qrSize + 20);
    ctx.strokeStyle = "#0d6b6b";
    ctx.lineWidth = 3;
    ctx.strokeRect(50, qrY, qrSize + 20, qrSize + 20);
    // Draw QR
    ctx.drawImage(qrCanvas, 60, qrY + 10, qrSize, qrSize);
  }

  // "Scan for more details" text
  ctx.fillStyle = "#0F2B23";
  ctx.font = "bold 26px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("Scan for more details", 250, qrY + 30);

  ctx.fillStyle = "#64748b";
  ctx.font = "16px Arial, sans-serif";
  ctx.fillText("Scan QR code to view full product", 250, qrY + 75);
  ctx.fillText("details, images & specifications online", 250, qrY + 100);

  // Product URL
  ctx.fillStyle = "#0d6b6b";
  ctx.font = "14px Arial, sans-serif";
  ctx.fillText(productUrl, 250, qrY + 140);

  // ─── Contact footer (gold gradient) ───
  const footerY = H - 110;
  const footerGrad = ctx.createLinearGradient(0, footerY, W, H);
  footerGrad.addColorStop(0, "#E6A23C");
  footerGrad.addColorStop(1, "#F9A825");
  ctx.fillStyle = footerGrad;
  ctx.fillRect(0, footerY, W, 110);

  // Call / WhatsApp
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("CALL / WHATSAPP", 50, footerY + 20);

  ctx.font = "bold 32px Arial, sans-serif";
  ctx.fillText(PHONE, 50, footerY + 45);

  // Website (right)
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("VISIT", W - 50, footerY + 20);
  ctx.font = "bold 22px Arial, sans-serif";
  ctx.fillText("www.vke-vidhi.com", W - 50, footerY + 48);

  return canvas;
}
