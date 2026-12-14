"use client";

/**
 * QRCodeTab — Admin tab for generating lifetime QR codes for products.
 *
 * Features:
 *  - Searchable product list (all 400+ products)
 *  - Click any product to generate its QR code instantly (client-side, no API)
 *  - QR encodes the product's public URL (https://www.vke-vidhi.com/product/<id>)
 *  - "Scan for more details" text above QR
 *  - Download QR as PNG (high-res 1024x1024 for print)
 *  - Print QR (for stickers / labels)
 *  - Copy URL button
 *  - Lifetime validity — QR is a static URL, never expires
 *  - Opens fast — product page is pre-rendered static HTML on Cloudflare CDN
 */

import { useEffect, useMemo, useState, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Search, Download, Printer, Copy, Check, QrCode, X, Loader2, RefreshCw, ExternalLink,
} from "lucide-react";
import { adminFetch } from "@/lib/admin-api";

interface Product {
  id: string;
  name: string;
  model?: string;
  mainCategoryId?: string;
  subcategoryId?: string;
  capacity?: string;
  power?: string;
  [k: string]: any;
}

interface Category {
  id: string;
  name: string;
  [k: string]: any;
}

interface ToastFn {
  (msg: string, type?: "success" | "error"): void;
}

const SITE_BASE = "https://www.vke-vidhi.com";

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

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const inputCls =
    "px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d6b6b]/30 focus:border-[#0d6b6b] transition-colors";
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

export default function QRCodeTab({ toast }: { toast: ToastFn }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminFetch<Product[]>("/api/admin/products").catch(() => []),
      adminFetch<Category[]>("/api/admin/categories").catch(() => []),
    ])
      .then(([p, c]) => {
        if (cancelled) return;
        // Sort by name for easy browsing
        const sorted = (Array.isArray(p) ? p : []).slice().sort((a, b) =>
          (a.name || "").localeCompare(b.name || ""),
        );
        setProducts(sorted);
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

  const reload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const catName = useMemo(() => {
    const m = new Map(categories.map((c) => [c.id, c.name]));
    return (id?: string) => (id ? m.get(id) || "—" : "—");
  }, [categories]);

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

  if (loading) return <Spinner label="Loading products for QR generation..." />;
  if (error) return <ErrorState msg={error} onRetry={reload} />;

  // ─── QR Detail Modal ───
  if (selected) {
    return (
      <QRDetailModal
        product={selected}
        catName={catName(selected.subcategoryId)}
        onClose={() => setSelected(null)}
        onToast={toast}
        copied={copied}
        setCopied={setCopied}
      />
    );
  }

  // ─── Product List ───
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23] flex items-center gap-2">
            <QrCode className="text-[#0d6b6b]" /> QR Code Generator
          </h2>
          <p className="text-sm text-slate-500">
            Generate lifetime QR codes for any product. Click a product to view & download its QR.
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
            onClick={reload}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
            title="Reload list"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-[#0d6b6b]/10 to-[#E6A23C]/10 border border-[#0d6b6b]/20">
        <div className="flex items-start gap-3">
          <QrCode className="text-[#0d6b6b] shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-slate-700">
            <p className="font-semibold text-[#0F2B23] mb-1">How it works</p>
            <ul className="space-y-0.5 text-xs text-slate-600">
              <li>• Each QR code encodes the product&apos;s public URL — <strong>valid for lifetime</strong>, never expires.</li>
              <li>• Scanning opens the product page instantly — pages are pre-rendered static HTML on Cloudflare CDN, so they load fast even on slow networks.</li>
              <li>• <strong>Download</strong> as high-res PNG (1024×1024) for print, or <strong>Print</strong> directly for stickers/labels.</li>
              <li>• &quot;Scan for more details&quot; text is included above each QR code.</li>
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
          <p className="text-xs text-slate-400">Click any product to generate QR</p>
        </div>
        <div className="max-h-[calc(100vh-280px)] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wide">
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">Model</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Category</th>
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
                      {catName(p.subcategoryId)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0d6b6b] text-white text-xs font-medium hover:bg-[#0F2B23] transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(p);
                        }}
                      >
                        <QrCode size={12} /> Generate QR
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
// QR Detail Modal — shows the QR code with download / print / copy
// ═══════════════════════════════════════════════════════════════

function QRDetailModal({
  product,
  catName,
  onClose,
  onToast,
  copied,
  setCopied,
}: {
  product: Product;
  catName: string;
  onClose: () => void;
  onToast: ToastFn;
  copied: boolean;
  setCopied: (v: boolean) => void;
}) {
  const qrRef = useRef<HTMLDivElement>(null);
  const productUrl = `${SITE_BASE}/product/${product.id}`;

  // Download QR as PNG (high-res for print)
  const downloadPNG = () => {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) {
      onToast("QR not ready yet, please wait", "error");
      return;
    }

    // Create a high-res composite canvas with "Scan for more details" text
    const size = 1024;
    const padding = 80;
    const qrSize = size - padding * 2;
    const composite = document.createElement("canvas");
    composite.width = size;
    composite.height = size + 160; // extra space for text
    const ctx = composite.getContext("2d");
    if (!ctx) return;

    // White background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, composite.width, composite.height);

    // "Scan for more details" text (top)
    ctx.fillStyle = "#0F2B23";
    ctx.font = "bold 44px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Scan for more details", composite.width / 2, 60);

    // Scale the QR canvas up
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, padding, 120, qrSize, qrSize);

    // Product name (bottom)
    ctx.fillStyle = "#0d6b6b";
    ctx.font = "bold 28px Arial, sans-serif";
    const name = product.name.length > 50 ? product.name.substring(0, 47) + "..." : product.name;
    ctx.fillText(name, composite.width / 2, composite.height - 80);

    // Model
    ctx.fillStyle = "#666666";
    ctx.font = "20px Arial, sans-serif";
    ctx.fillText(product.model || "", composite.width / 2, composite.height - 40);

    // Download
    composite.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `QR-${(product.model || product.id).replace(/[^a-zA-Z0-9]/g, "_")}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast("QR PNG downloaded (1024×1024)");
    }, "image/png");
  };

  // Print QR (for stickers / labels)
  const printQR = () => {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas) {
      onToast("QR not ready yet, please wait", "error");
      return;
    }
    const dataUrl = canvas.toDataURL("image/png");

    const printWindow = window.open("", "_blank", "width=600,height=800");
    if (!printWindow) {
      onToast("Pop-up blocked. Please allow pop-ups to print.", "error");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>QR Code — ${product.name}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; padding: 40px; text-align: center; }
          .header { font-size: 28px; font-weight: bold; color: #0F2B23; margin-bottom: 20px; }
          .qr-container { display: flex; justify-content: center; margin: 20px 0; }
          .qr-container img { width: 400px; height: 400px; }
          .product-name { font-size: 18px; font-weight: bold; color: #0d6b6b; margin-top: 20px; }
          .product-model { font-size: 14px; color: #666; margin-top: 5px; }
          .url { font-size: 12px; color: #999; margin-top: 15px; word-break: break-all; }
          .footer { margin-top: 30px; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 15px; }
          @media print { body { padding: 20px; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">Scan for more details</div>
        <div class="qr-container"><img src="${dataUrl}" alt="QR Code" /></div>
        <div class="product-name">${product.name}</div>
        <div class="product-model">Model: ${product.model || "—"}</div>
        <div class="url">${productUrl}</div>
        <div class="footer">Vishvakarma Techno Steel Equipments (VTSE) — www.vke-vidhi.com</div>
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Copy URL to clipboard
  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(productUrl);
      setCopied(true);
      onToast("Product URL copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast("Failed to copy URL", "error");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 sticky top-0 bg-white z-10 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0d6b6b]/10 flex items-center justify-center">
              <QrCode className="text-[#0d6b6b]" size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F2B23]">QR Code Generated</h2>
              <p className="text-xs text-slate-500">Lifetime validity · Static URL · Fast load</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* QR Code */}
          <div
            ref={qrRef}
            className="flex flex-col items-center bg-gradient-to-br from-slate-50 to-white p-8 rounded-2xl border border-slate-200 mb-6"
          >
            <p className="text-xl font-bold text-[#0F2B23] mb-4 text-center">
              Scan for more details
            </p>
            <div className="bg-white p-4 rounded-xl shadow-sm">
              <QRCodeCanvas
                value={productUrl}
                size={280}
                level="H"
                marginSize={2}
                includeMargin={true}
                fgColor="#0F2B23"
                bgColor="#ffffff"
              />
            </div>
            <p className="mt-4 text-sm font-semibold text-[#0d6b6b] text-center line-clamp-2 max-w-md">
              {product.name}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">{product.model}</p>
          </div>

          {/* URL display */}
          <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Encoded URL</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm text-slate-700 truncate">{productUrl}</code>
              <button
                onClick={copyUrl}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 shrink-0"
                title="Copy URL"
              >
                {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
              </button>
              <a
                href={productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 shrink-0"
                title="Open product page"
              >
                <ExternalLink size={14} />
              </a>
            </div>
          </div>

          {/* Product info */}
          <div className="grid grid-cols-2 gap-3 mb-6 text-sm">
            <div className="p-3 rounded-lg bg-white border border-slate-200">
              <p className="text-xs text-slate-400 uppercase">Category</p>
              <p className="font-medium text-slate-700">{catName}</p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-slate-200">
              <p className="text-xs text-slate-400 uppercase">Capacity</p>
              <p className="font-medium text-slate-700">{product.capacity || "—"}</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={downloadPNG}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white text-sm font-semibold shadow-md hover:shadow-lg transition-shadow"
            >
              <Download size={16} /> Download PNG (1024×1024)
            </button>
            <button
              onClick={printQR}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border-2 border-[#0d6b6b] text-[#0d6b6b] text-sm font-semibold hover:bg-[#0d6b6b]/5 transition-colors"
            >
              <Printer size={16} /> Print QR Sticker
            </button>
          </div>

          {/* Tips */}
          <div className="mt-6 p-4 rounded-xl bg-[#E6A23C]/10 border border-[#E6A23C]/20">
            <p className="text-xs text-slate-700">
              <strong>💡 Tips for using QR codes:</strong>
            </p>
            <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc list-inside">
              <li>Print on product packaging, brochures, or display stickers</li>
              <li>Customers scan to instantly view full product details on their phone</li>
              <li>QR works offline once the page is cached in the browser</li>
              <li>Lifetime validity — URL is permanent, no renewal needed</li>
              <li>High error correction (level H) — QR still scans even if partially damaged</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
