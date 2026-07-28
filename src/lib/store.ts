"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  id: string;
  name: string;
  model: string;
  capacity: string;
  price?: string;
  qty: number;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  removeItem: (id: string) => void;
  updateQty: (id: string, qty: number) => void;
  clearCart: () => void;
  setOpen: (open: boolean) => void;
  totalItems: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      addItem: (item, qty = 1) =>
        set((state) => {
          const existing = state.items.find((i) => i.id === item.id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.id === item.id ? { ...i, qty: i.qty + qty } : i
              ),
            };
          }
          return { items: [...state.items, { ...item, qty }] };
        }),
      removeItem: (id) =>
        set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
      updateQty: (id, qty) =>
        set((state) => ({
          items:
            qty <= 0
              ? state.items.filter((i) => i.id !== id)
              : state.items.map((i) => (i.id === id ? { ...i, qty } : i)),
        })),
      clearCart: () => set({ items: [] }),
      setOpen: (open) => set({ isOpen: open }),
      totalItems: () => get().items.reduce((sum, i) => sum + i.qty, 0),
    }),
    { name: "vtse-cart" }
  )
);

interface UIState {
  adminOpen: boolean;
  adminTab: string;
  openAdmin: (tab?: string) => void;
  closeAdmin: () => void;
  setAdminTab: (tab: string) => void;
}

export const useUI = create<UIState>((set) => ({
  adminOpen: false,
  adminTab: "dashboard",
  openAdmin: (tab = "dashboard") => set({ adminOpen: true, adminTab: tab }),
  closeAdmin: () => set({ adminOpen: false }),
  setAdminTab: (tab) => set({ adminTab: tab }),
}));
