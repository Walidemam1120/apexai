'use server';

import { revalidatePath } from 'next/cache';
import { OrderStatus, SellerStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getI18n } from '@/lib/i18n';
import { setOrderStatus } from '@/lib/orders';
import { setCommissionRate } from '@/lib/settings';

export type AdminState = { error?: string; ok?: boolean };

function clean(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

async function requireAdmin() {
  const user = await getCurrentUser();
  return user && user.role === 'admin' ? user : null;
}

export async function updateSellerStatus(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;
  const sellerProfileId = clean(formData.get('sellerProfileId'));
  const next = clean(formData.get('status'));
  if (next !== 'approved' && next !== 'rejected' && next !== 'pending') return;
  await prisma.sellerProfile.update({
    where: { id: sellerProfileId },
    data: { status: next as SellerStatus },
  });
  revalidatePath('/admin/sellers');
  revalidatePath('/admin');
}

export async function createCategory(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const { t } = await getI18n();
  const admin = await requireAdmin();
  if (!admin) return { error: t('no_permission') };

  const nameAr = clean(formData.get('nameAr'));
  const nameEn = clean(formData.get('nameEn')) || nameAr;
  if (!nameAr) return { error: t('required_fields') };

  const base = (clean(formData.get('slug')) || nameEn)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  let slug = base || `cat-${Date.now()}`;
  const existing = await prisma.category.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  await prisma.category.create({ data: { nameAr, nameEn, slug } });
  revalidatePath('/admin/categories');
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function deleteCategory(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;
  const id = clean(formData.get('id'));
  const products = await prisma.product.count({ where: { categoryId: id } });
  if (products > 0) return;
  await prisma.category.delete({ where: { id } });
  revalidatePath('/admin/categories');
  revalidatePath('/', 'layout');
}

export async function updateOrderStatus(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;
  const orderId = clean(formData.get('orderId'));
  const next = clean(formData.get('status'));
  if (!['pending', 'confirmed', 'delivered', 'cancelled'].includes(next)) return;
  await setOrderStatus(orderId, next as OrderStatus);
  revalidatePath('/admin/orders');
  revalidatePath('/admin');
  revalidatePath('/seller/orders');
  revalidatePath(`/orders/${orderId}`);
}

export async function saveSettings(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const { t } = await getI18n();
  const admin = await requireAdmin();
  if (!admin) return { error: t('no_permission') };
  const rate = clean(formData.get('commissionRate'));
  const result = await setCommissionRate(rate);
  if (!result.ok) return { error: t('required_fields') };
  revalidatePath('/admin/settings');
  revalidatePath('/admin');
  return { ok: true };
}

/**
 * Admin review of a merchant product. Until this runs, the product is stored as
 * pending and never appears in the merchants section.
 */
export async function reviewMerchantProduct(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return;
  const id = clean(formData.get('id'));
  const decision = clean(formData.get('decision'));
  const note = clean(formData.get('note')).slice(0, 300);
  if (decision !== 'approved' && decision !== 'rejected') return;

  const product = await prisma.product.findUnique({
    where: { id },
    include: { seller: { include: { sellerProfile: true } } },
  });
  if (!product || !product.seller.sellerProfile?.marketplace) return;

  await prisma.product.update({
    where: { id },
    data: { approval: decision, reviewNote: note || null, reviewedAt: new Date() },
  });
  revalidatePath('/admin/merchants');
  revalidatePath('/admin');
  revalidatePath('/merchants');
  revalidatePath('/');
}
