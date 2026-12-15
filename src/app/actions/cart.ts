'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { readCart, writeCart, mergeLine, type CartLine } from '@/lib/cart';
import { getI18n } from '@/lib/i18n';

export type CartState = { error?: string; ok?: boolean };

function clean(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function addToCart(_prev: CartState, formData: FormData): Promise<CartState> {
  const { t } = await getI18n();
  const productId = clean(formData.get('productId'));
  const size = clean(formData.get('size'));
  const color = clean(formData.get('color'));
  const qty = Math.floor(Number(formData.get('qty')));

  if (!productId || !size || !color) return { error: t('invalid_variant') };
  if (!Number.isFinite(qty) || qty < 1) return { error: t('qty_positive') };

  const product = await prisma.product.findFirst({
    where: { id: productId, status: 'active', approval: 'approved' },
    include: { variants: true },
  });
  if (!product) return { error: t('order_failed') };
  // Nothing with no price may enter a cart: it would price at zero.
  if (Number(product.retailPrice) <= 0) return { error: t('price_pending_note') };
  const valid = product.variants.some((variant) => variant.size === size && variant.color === color);
  if (!valid) return { error: t('invalid_variant') };

  const lines = await readCart();
  const existing = lines.find(
    (line) => line.productId === productId && line.size === size && line.color === color,
  );
  const already = existing?.qty ?? 0;
  if (already + qty > product.stock) return { error: t('stock_issue') };

  await writeCart(mergeLine(lines, { productId, size, color, qty }));
  revalidatePath('/cart');
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function updateLine(formData: FormData) {
  const lines = await readCart();
  const productId = clean(formData.get('productId'));
  const size = clean(formData.get('size'));
  const color = clean(formData.get('color'));
  const qty = Math.floor(Number(formData.get('qty')));
  const next: CartLine[] = lines
    .map((line) =>
      line.productId === productId && line.size === size && line.color === color
        ? { ...line, qty: Number.isFinite(qty) ? Math.min(Math.max(qty, 0), 999) : line.qty }
        : line,
    )
    .filter((line) => line.qty > 0);
  await writeCart(next);
  revalidatePath('/cart');
  revalidatePath('/', 'layout');
}

export async function removeLine(formData: FormData) {
  const lines = await readCart();
  const productId = clean(formData.get('productId'));
  const size = clean(formData.get('size'));
  const color = clean(formData.get('color'));
  await writeCart(
    lines.filter(
      (line) => !(line.productId === productId && line.size === size && line.color === color),
    ),
  );
  revalidatePath('/cart');
  revalidatePath('/', 'layout');
}
