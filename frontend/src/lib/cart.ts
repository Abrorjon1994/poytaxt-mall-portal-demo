"use client";

import { useEffect, useState } from "react";

export interface CartEntry {
  productId: number;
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

  const addItem = (entry: Omit<CartEntry, "quantity">) => {
    const current = readCart();
    const existing = current.find((it) => it.productId === entry.productId);
    const next = existing
      ? current.map((it) =>
          it.productId === entry.productId
            ? { ...it, quantity: Math.min(it.quantity + 1, 20) }
            : it
        )
      : [...current, { ...entry, quantity: 1 }];
    writeCart(next);
  };

  const updateQty = (productId: number, quantity: number) => {
    const current = readCart();
    const next =
      quantity <= 0
        ? current.filter((it) => it.productId !== productId)
        : current.map((it) =>
            it.productId === productId
              ? { ...it, quantity: Math.min(quantity, 20) }
              : it
          );
    writeCart(next);
  };

  const removeItem = (productId: number) => {
    const next = readCart().filter((it) => it.productId !== productId);
    writeCart(next);
  };

  const clearCart = () => {
    writeCart([]);
  };

  const totalCount = items.reduce((acc, it) => acc + it.quantity, 0);
  const subtotalUzs = items.reduce((acc, it) => acc + it.priceUzs * it.quantity, 0);

  return { items, addItem, updateQty, removeItem, clearCart, totalCount, subtotalUzs };
}
