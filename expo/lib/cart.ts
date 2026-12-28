import { useSyncExternalStore } from "react";

// The order being rung up: dish id to quantity. Shared by the register and the payment sheet.
let cart: Record<string, number> = {};
const listeners = new Set<() => void>();

function publish(next: Record<string, number>) {
  cart = next;
  for (const notify of listeners) notify();
}
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
const read = () => cart;

export function changeQuantity(dishId: string, delta: number) {
  const quantity = Math.min(999, (cart[dishId] ?? 0) + delta);
  const next = { ...cart, [dishId]: quantity };
  if (quantity <= 0) delete next[dishId];
  publish(next);
}

export function clearCart() {
  publish({});
}

export function useCart() {
  return useSyncExternalStore(subscribe, read, read);
}

export function orderOf<D extends { id: string; priceCents: number }>(dishes: D[], quantities: Record<string, number>) {
  const lines = dishes.flatMap((dish) => {
    const quantity = quantities[dish.id] ?? 0;
    return quantity > 0 ? [{ dish, quantity }] : [];
  });
  return {
    lines,
    count: lines.reduce((sum, l) => sum + l.quantity, 0),
    totalCents: lines.reduce((sum, l) => sum + l.quantity * l.dish.priceCents, 0),
  };
}
