'use server';

import { redirect } from 'next/navigation';
import { readCart, writeCart } from '@/lib/cart';
import { createOrder } from '@/lib/orders';
import { getCurrentUser } from '@/lib/auth';
import { getI18n } from '@/lib/i18n';
import { prisma } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { isCheckoutHeld } from '@/lib/pi-mode';

export type CheckoutState = { error?: string };

function clean(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const { t } = await getI18n();
  // The button is hidden while the demo prices are in place; this is the part
  // that actually refuses the order, so a stale tab cannot place one either.
  if (isCheckoutHeld()) return { error: t('checkout_held') };
  const user = await getCurrentUser();
  if (!user) return { error: t('login_required') };
  if (user.role === 'admin') return { error: t('no_permission') };

  const address = clean(formData.get('address'));
  const phone = clean(formData.get('phone'));
  if (!address || !phone) return { error: t('required_fields') };

  const lines = await readCart();
  if (lines.length === 0) return { error: t('cart_empty') };

  const result = await createOrder({ customerId: user.id, address, phone, lines });
  if (!result.ok) {
    if (result.error === 'stock') return { error: t('stock_issue') };
    if (result.error === 'variant') return { error: t('invalid_variant') };
    if (result.error === 'empty') return { error: t('cart_empty') };
    return { error: t('order_failed') };
  }

  await writeCart([]);
  if (user.phone !== phone) {
    await prisma.user.update({ where: { id: user.id }, data: { phone } });
  }
  revalidatePath('/', 'layout');
  redirect(`/orders/${result.orderId}?created=1`);
}
