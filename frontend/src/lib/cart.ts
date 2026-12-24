"use client";

import { useEffect, useState } from "react";

export interface CartEntry {
  productId: number;
  variantId?: number | null;
  variantLabelUz?: string;
  variantLabelRu?: string;
  storeSlug: string;
  storeName: string;
  floorNumber: number;
  nameUz: string;
  nameRu: string;
  priceUzs: number;
  imageUrl: string;
  quantity: number;
}

const STORAGE_KEY = "poytaxt_cart_v1";

function entryKey(productId: number, variantId?: number | null): string {
  return `${productId}:${variantId ?? "base"}`;
}

function readCart(): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(items: CartEntry[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event("poytaxt-cart-updated"));
  } catch {
    // ignore quota errors
  }
}

export function useCart() {
  const [items, setItems] = useState<CartEntry[]>([]);

  useEffect(() => {
    const sync = () => setItems(readCart());
    sync();
    window.addEventListener("poytaxt-cart-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("poytaxt-cart-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const addItem = (entry: Omit<CartEntry, "quantity">, qty = 1) => {
    const current = readCart();
    const targetKey = entryKey(entry.productId, entry.variantId);
    const existing = current.find(
      (it) => entryKey(it.productId, it.variantId) === targetKey
    );
    const next = existing
      ? current.map((it) =>
          entryKey(it.productId, it.variantId) === targetKey
            ? { ...it, quantity: Math.min(it.quantity + qty, 20) }
            : it
        )
      : [...current, { ...entry, quantity: Math.max(1, Math.min(qty, 20)) }];
    writeCart(next);
  };

  const updateQty = (productId: number, quantity: number, variantId?: number | null) => {
    const current = readCart();
    const targetKey = entryKey(productId, variantId);
    const next =
      quantity <= 0
        ? current.filter((it) => entryKey(it.productId, it.variantId) !== targetKey)
        : current.map((it) =>
            entryKey(it.productId, it.variantId) === targetKey
              ? { ...it, quantity: Math.min(quantity, 20) }
              : it
          );
    writeCart(next);
  };

  const removeItem = (productId: number, variantId?: number | null) => {
    const targetKey = entryKey(productId, variantId);
    const next = readCart().filter(
      (it) => entryKey(it.productId, it.variantId) !== targetKey
    );
    writeCart(next);
  };

  const getItemQty = (productId: number, variantId?: number | null): number => {
    const targetKey = entryKey(productId, variantId);
    return (
      items.find((it) => entryKey(it.productId, it.variantId) === targetKey)?.quantity ?? 0
    );
  };

  const clearCart = () => {
    writeCart([]);
  };

  const totalCount = items.reduce((acc, it) => acc + it.quantity, 0);
  const subtotalUzs = items.reduce((acc, it) => acc + it.priceUzs * it.quantity, 0);

  return {
    items,
    addItem,
    updateQty,
    removeItem,
    getItemQty,
    clearCart,
    totalCount,
    subtotalUzs,
  };
}
