import { useEffect, useState } from 'react';

export type GuestCartItem = { product_id: string; quantity: number };

const KEY = 'guest-cart-v1';
const EVENT = 'guest-cart-changed';

function read(): GuestCartItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is GuestCartItem =>
        i && typeof i.product_id === 'string' && Number.isInteger(i.quantity) && i.quantity > 0,
    );
  } catch {
    return [];
  }
}

function write(items: GuestCartItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // التخزين المحلي غير متاح؛ تظل السلة في الذاكرة فقط لهذه الجلسة
  }
  window.dispatchEvent(new Event(EVENT));
}

export function readGuestCart(): GuestCartItem[] {
  return read();
}

export function addGuestItem(productId: string, quantity: number, stock: number) {
  const items = read();
  const found = items.find((i) => i.product_id === productId);
  const qty = Math.min((found?.quantity ?? 0) + quantity, Math.max(stock, 1));
  if (found) found.quantity = qty;
  else items.push({ product_id: productId, quantity: qty });
  write(items);
}

export function setGuestQuantity(productId: string, quantity: number, stock: number) {
  const items = read();
  const found = items.find((i) => i.product_id === productId);
  if (!found) return;
  if (quantity < 1) {
    write(items.filter((i) => i.product_id !== productId));
    return;
  }
  found.quantity = Math.min(quantity, Math.max(stock, 1));
  write(items);
}

export function removeGuestItem(productId: string) {
  write(read().filter((i) => i.product_id !== productId));
}

export function clearGuestItems(productIds: string[]) {
  const set = new Set(productIds);
  write(read().filter((i) => !set.has(i.product_id)));
}

export function useGuestCart() {
  const [items, setItems] = useState<GuestCartItem[]>(() => read());
  useEffect(() => {
    const sync = () => setItems(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return items;
}
