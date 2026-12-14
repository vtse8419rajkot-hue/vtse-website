"use client";

/**
 * HomepageProductsTab — Admin tab for assigning display order numbers
 * to products on the homepage.
 *
 * Features:
 *  - Search all products
 *  - Assign order numbers (1, 2, 3...) to products
 *  - Products with order > 0 appear first on the homepage, in that order
 *  - Drag-free simple number input — just type 1, 2, 3...
 *  - Save button persists the order to the API
 *  - Live preview of current homepage order
 */

import { useEffect, useState, useMemo } from "react";
import {
  Search, Save, Loader2, RefreshCw, X, ArrowUp, ArrowDown, Hash, Home, Check,
} from "lucide-react";
import { adminFetch, adminPost } from "@/lib/admin-api";

interface Product {
  id: string;
  name: string;
  model?: string;
  homepageOrder?: number;
  [k: string]: any;
}

interface ToastFn {
  (msg: string, type?: "success" | "error"): void;
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const inputCls =
    "px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d6b6b]/30 focus:border-[#0d6b6b] transition-colors";
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

export default function HomepageProductsTab({ toast }: { toast: ToastFn }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Record<string, number>>({});
  const [originalOrders, setOriginalOrders] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showOnlyOrdered, setShowOnlyOrdered] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Fetch all products (lightweight list)
      const allProducts = await fetch(
        "https://vtse-api.vtse-rjt.workers.dev/api/products/list",
      ).then((r) => r.json());

      // Fetch current homepage order
      const token = localStorage.getItem("vtse_admin_token");
      const orderResp = await fetch(
        "https://vtse-api.vtse-rjt.workers.dev/api/admin/homepage-order",
        { headers: { Authorization: `Bearer ${token}` } },
      ).then((r) => r.json());

      const orderMap: Record<string, number> = {};
      if (Array.isArray(orderResp)) {
        orderResp.forEach((p: any) => {
          orderMap[p.id] = p.homepageOrder || 0;
        });
      }

      // Sort: products with order first (by order number), then rest by name
      const sorted = [...allProducts].sort((a, b) => {
        const ao = orderMap[a.id] || 0;
        const bo = orderMap[b.id] || 0;
        if (ao > 0 && bo > 0) return ao - bo;
        if (ao > 0) return -1;
        if (bo > 0) return 1;
        return (a.name || "").localeCompare(b.name || "");
      });

      setProducts(sorted);
      setOrders(orderMap);
      setOriginalOrders(orderMap);
    } catch (e: any) {
      toast("Failed to load: " + e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    let list = products;
    if (showOnlyOrdered) {
      list = list.filter((p) => (orders[p.id] || 0) > 0);
    }
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.model || "").toLowerCase().includes(q) ||
        (p.id || "").toLowerCase().includes(q),
    );
  }, [products, search, showOnlyOrdered, orders]);

  const hasChanges = useMemo(() => {
    const allKeys = new Set([...Object.keys(orders), ...Object.keys(originalOrders)]);
    for (const key of allKeys) {
      if ((orders[key] || 0) !== (originalOrders[key] || 0)) return true;
    }
    return false;
  }, [orders, originalOrders]);

  const handleOrderChange = (productId: string, value: string) => {
    const num = parseInt(value) || 0;
    if (num < 0) return;
    setOrders((prev) => ({ ...prev, [productId]: num }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Only send products with order > 0
      const cleanOrders: Record<string, number> = {};
      Object.entries(orders).forEach(([id, order]) => {
        if (order > 0) cleanOrders[id] = order;
      });

      const token = localStorage.getItem("vtse_admin_token");
      const resp = await fetch(
        "https://vtse-api.vtse-rjt.workers.dev/api/admin/homepage-order",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ orders: cleanOrders }),
        },
      );

      if (!resp.ok) throw new Error("Failed to save");
      const result = await resp.json();

      setOriginalOrders({ ...orders });
      toast(`Homepage order saved! ${result.updated} products ranked.`);
      loadData(); // Reload to re-sort
    } catch (e: any) {
      toast("Save failed: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () => {
    if (!window.confirm("Clear all homepage order numbers? Products will revert to default sorting.")) return;
    setOrders({});
  };

  const orderedCount = Object.values(orders).filter((v) => v > 0).length;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-[#0d6b6b]" />
        <p className="mt-3 text-sm">Loading products...</p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2B23] flex items-center gap-2">
            <Home className="text-[#0d6b6b]" /> Homepage Products
          </h2>
          <p className="text-sm text-slate-500">
            Assign order numbers (1, 2, 3...) to products. Products with numbers appear first on the homepage in that order.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
            title="Reload"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50"
          >
            <X size={14} /> Clear All
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-semibold shadow-md transition-all ${
              hasChanges && !saving
                ? "bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] hover:shadow-lg"
                : "bg-slate-300 cursor-not-allowed"
            }`}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? "Saving..." : "Save Order"}
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-[#0d6b6b]/10 to-[#E6A23C]/10 border border-[#0d6b6b]/20">
        <div className="flex items-start gap-3">
          <Hash className="text-[#0d6b6b] shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-slate-700">
            <p className="font-semibold text-[#0F2B23] mb-1">How it works</p>
            <ul className="space-y-0.5 text-xs text-slate-600">
              <li>• Enter number <strong>1</strong> for the product you want to show <strong>first</strong> on the homepage</li>
              <li>• Enter number <strong>2</strong> for the second product, and so on</li>
              <li>• Products with numbers appear first, sorted by their number (1 → 2 → 3...)</li>
              <li>• Products without numbers appear after, sorted by name</li>
              <li>• Click <strong>Save Order</strong> to apply changes to the live homepage</li>
            </ul>
            <p className="mt-2 text-xs font-semibold text-[#0d6b6b]">
              Currently ranked: {orderedCount} product{orderedCount !== 1 ? "s" : ""}
              {hasChanges && <span className="text-amber-600"> · Unsaved changes!</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Search + filter */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search products by name, model, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-full"
          />
        </div>
        <button
          onClick={() => setShowOnlyOrdered(!showOnlyOrdered)}
          className={`px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
            showOnlyOrdered
              ? "bg-[#0d6b6b] text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {showOnlyOrdered ? "Showing Ranked Only" : "Show Ranked Only"}
        </button>
      </div>

      {/* Product list */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-3 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Showing <strong>{filtered.length}</strong> of {products.length} products
          </p>
          <p className="text-xs text-slate-400">Enter order number (1, 2, 3...)</p>
        </div>
        <div className="max-h-[calc(100vh-380px)] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr className="text-left text-xs text-slate-500 uppercase tracking-wide">
                <th className="px-4 py-3 font-medium w-20">Order #</th>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">Model</th>
                <th className="px-4 py-3 font-medium text-right w-24">Actions</th>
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
                filtered.map((p) => {
                  const order = orders[p.id] || 0;
                  const hasChanged = order !== (originalOrders[p.id] || 0);
                  return (
                    <tr
                      key={p.id}
                      className={`border-t border-slate-100 hover:bg-[#0d6b6b]/5 transition-colors ${
                        order > 0 ? "bg-amber-50/40" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          value={order || ""}
                          onChange={(e) => handleOrderChange(p.id, e.target.value)}
                          placeholder="—"
                          className={`w-16 px-2 py-1.5 rounded-lg border text-center font-bold text-sm transition-colors ${
                            order > 0
                              ? "border-[#0d6b6b] bg-white text-[#0d6b6b]"
                              : "border-slate-200 bg-slate-50 text-slate-400"
                          } focus:outline-none focus:ring-2 focus:ring-[#0d6b6b]/30 ${hasChanged ? "ring-2 ring-amber-400" : ""}`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800 line-clamp-1">{p.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{p.id}</div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell text-slate-600 font-mono text-xs">
                        {p.model || "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => {
                              // Find the next available order number
                              const maxOrder = Math.max(0, ...Object.values(orders));
                              setOrders((prev) => ({ ...prev, [p.id]: maxOrder + 1 }));
                            }}
                            className="p-1.5 rounded-lg hover:bg-[#0d6b6b]/10 text-[#0d6b6b]"
                            title="Set next available number"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            onClick={() => setOrders((prev) => {
                              const copy = { ...prev };
                              delete copy[p.id];
                              return copy;
                            })}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                            title="Remove order"
                          >
                            <ArrowDown size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Save button at bottom too */}
      {hasChanges && (
        <div className="sticky bottom-0 mt-4 p-4 rounded-xl bg-white border-2 border-amber-300 shadow-lg flex items-center justify-between">
          <p className="text-sm font-medium text-amber-700">
            You have unsaved changes! Click Save to apply to the live homepage.
          </p>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0d6b6b] to-[#0F2B23] text-white text-sm font-semibold shadow-md hover:shadow-lg disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            {saving ? "Saving..." : "Save Now"}
          </button>
        </div>
      )}
    </div>
  );
}
