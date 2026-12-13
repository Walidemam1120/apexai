import { cookies } from 'next/headers';
import { APP_COOKIE_OPTIONS } from './cookies';

export const CART_COOKIE = 'apexai_cart';
const MAX_LINES = 40;

export type CartLine = { productId: string; size: string; color: string; qty: number };

function normalize(lines: unknown): CartLine[] {
  if (!Array.isArray(lines)) return [];
  const out: CartLine[] = [];
  for (const raw of lines) {
    if (!raw || typeof raw !== 'object') continue;
    const line = raw as Record<string, unknown>;
    const productId = typeof line.productId === 'string' ? line.productId : '';
    const size = typeof line.size === 'string' ? line.size : '';
    const color = typeof line.color === 'string' ? line.color : '';
    const qty = Math.floor(Number(line.qty));
    if (!productId || !size || !color || !Number.isFinite(qty) || qty < 1) continue;
    out.push({ productId, size, color, qty: Math.min(qty, 999) });
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

export async function readCart(): Promise<CartLine[]> {
  const store = await cookies();
  const raw = store.get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    return normalize(JSON.parse(decodeURIComponent(raw)));
  } catch {
    return [];
  }
}

export async function writeCart(lines: CartLine[]) {
  const store = await cookies();
  const payload = encodeURIComponent(JSON.stringify(normalize(lines)));
  store.set(CART_COOKIE, payload, {
    ...APP_COOKIE_OPTIONS,
    httpOnly: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function cartCount(): Promise<number> {
  const lines = await readCart();
  return lines.reduce((sum, line) => sum + line.qty, 0);
}

export function sameLine(a: CartLine, b: CartLine) {
  return a.productId === b.productId && a.size === b.size && a.color === b.color;
}

export function mergeLine(lines: CartLine[], incoming: CartLine): CartLine[] {
  const next = [...lines];
  const index = next.findIndex((line) => sameLine(line, incoming));
  if (index >= 0) {
    next[index] = { ...next[index], qty: Math.min(next[index].qty + incoming.qty, 999) };
  } else {
    next.push(incoming);
  }
  return next;
}
