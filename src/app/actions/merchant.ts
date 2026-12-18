'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getI18n } from '@/lib/i18n';
import { saveUploadedImageToDb } from '@/lib/uploads';
import { getCommissionRate } from '@/lib/settings';
import { EGYPT_GOVERNORATES, normalizeEgyptPhone, piPriceToEgp, requireMerchant } from '@/lib/merchant';

export type MerchantState = { error?: string; ok?: boolean };

function clean(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

function wholeNumber(value: FormDataEntryValue | null): number {
  return Number.parseInt(String(value ?? '').replace(/[^\d]/g, ''), 10);
}

/**
 * A merchant signs themselves up from inside the app, right after Pi sign-in.
 * The store is live immediately; every product they submit still waits for the
 * admin's approval before it is shown in the merchants section.
 */
export async function registerMerchant(_prev: MerchantState, formData: FormData): Promise<MerchantState> {
  const { t } = await getI18n();
  const user = await getCurrentUser();
  if (!user) return { error: t('login_required') };

  const existing = await prisma.sellerProfile.findUnique({ where: { userId: user.id } });
  if (existing) {
    if (existing.marketplace) redirect('/merchant');
    return { error: t('merchant_profile_taken') };
  }

  const storeName = clean(formData.get('storeName'));
  const description = clean(formData.get('description'));
  const phoneRaw = clean(formData.get('contactPhone'));
  const governorate = clean(formData.get('governorate'));

  if (storeName.length < 2 || storeName.length > 60) return { error: t('merchant_store_name_error') };
  if (description.length < 10 || description.length > 600) return { error: t('merchant_description_error') };
  const contactPhone = normalizeEgyptPhone(phoneRaw);
  if (!contactPhone) return { error: t('merchant_phone_error') };
  if (!EGYPT_GOVERNORATES.includes(governorate)) return { error: t('merchant_governorate_error') };

  await prisma.sellerProfile.create({
    data: {
      userId: user.id,
      storeName,
      description,
      contactPhone,
      governorate,
      // Self-serve stores open at once; the review gate is per product.
      status: 'approved',
      marketplace: true,
    },
  });

  revalidatePath('/merchant');
  revalidatePath('/merchants');
  redirect('/merchant?welcome=1');
}

/**
 * Creates or edits one merchant product. New products are stored as pending and
 * never reach the storefront until an admin approves them. Stock and wording can
 * be changed later without losing that approval.
 */
export async function saveMerchantProduct(_prev: MerchantState, formData: FormData): Promise<MerchantState> {
  const { t } = await getI18n();
  const { user } = await requireMerchant('/merchant');

  const id = clean(formData.get('id'));
  const name = clean(formData.get('name'));
  const description = clean(formData.get('description'));
  const categoryId = clean(formData.get('categoryId'));
  const pricePi = wholeNumber(formData.get('pricePi'));
  const stock = wholeNumber(formData.get('stock'));

  if (name.length < 3 || name.length > 80) return { error: t('merchant_name_error') };
  if (description.length < 10 || description.length > 800) return { error: t('merchant_description_error') };
  if (!Number.isFinite(pricePi) || pricePi < 1 || pricePi > 100000) return { error: t('merchant_price_error') };
  if (!Number.isFinite(stock) || stock < 0 || stock > 100000) return { error: t('merchant_stock_error') };

  const category = categoryId ? await prisma.category.findUnique({ where: { id: categoryId } }) : null;
  if (!category) return { error: t('merchant_category_error') };

  const file = formData.get('image');
  let uploaded: { mimeType: string; data: Uint8Array<ArrayBuffer> } | null = null;
  if (file instanceof File && file.size > 0) {
    const saved = await saveUploadedImageToDb(file);
    if (!saved.ok) return { error: t('merchant_image_error') };
    uploaded = { mimeType: saved.mimeType, data: saved.data };
  }

  const existing = id
    ? await prisma.product.findFirst({ where: { id, sellerId: user.id }, include: { images: { select: { id: true } } } })
    : null;
  if (id && !existing) return { error: t('no_permission') };
  if (!id && !uploaded) return { error: t('merchant_image_required') };

  const retailPrice = piPriceToEgp(pricePi);

  let productId = existing?.id ?? '';
  if (existing) {
    await prisma.product.update({
      where: { id: existing.id },
      data: { titleAr: name, titleEn: name, description, categoryId: category.id, retailPrice, stock },
    });
  } else {
    const commissionRate = await getCommissionRate();
    const created = await prisma.product.create({
      data: {
        sellerId: user.id,
        categoryId: category.id,
        titleAr: name,
        titleEn: name,
        description,
        retailPrice,
        // The merchants section is one price, one piece: no wholesale tier.
        wholesalePrice: 0,
        wholesaleMinQty: 1,
        stock,
        status: 'active',
        approval: 'pending',
        commissionRate,
        // A single implicit variant keeps the cart and the order path unchanged.
        variants: { create: [{ size: 'مقاس موحد', color: 'لون موحد', position: 0 }] },
      },
    });
    productId = created.id;
  }

  if (uploaded) {
    const position = existing ? existing.images.length : 0;
    const image = await prisma.productImage.create({
      data: { productId, url: '', mimeType: uploaded.mimeType, data: uploaded.data, position },
    });
    await prisma.productImage.update({
      where: { id: image.id },
      data: { url: `/api/media/${image.id}` },
    });
  }

  revalidatePath('/merchant');
  revalidatePath('/merchants');
  revalidatePath('/admin/merchants');
  revalidatePath('/');
  redirect('/merchant?saved=1');
}

/** Pauses or resumes one of the merchant's own products. */
export async function toggleMerchantProduct(formData: FormData) {
  const { user } = await requireMerchant('/merchant');
  const id = clean(formData.get('id'));
  const product = await prisma.product.findFirst({ where: { id, sellerId: user.id } });
  if (!product) return;

  await prisma.product.update({
    where: { id: product.id },
    data: { status: product.status === 'active' ? 'hidden' : 'active' },
  });
  revalidatePath('/merchant');
  revalidatePath('/merchants');
}

export async function deleteMerchantProduct(formData: FormData) {
  const { user } = await requireMerchant('/merchant');
  const id = clean(formData.get('id'));
  const product = await prisma.product.findFirst({ where: { id, sellerId: user.id } });
  if (!product) return;

  const ordered = await prisma.orderItem.count({ where: { productId: product.id } });
  if (ordered > 0) {
    await prisma.product.update({ where: { id: product.id }, data: { status: 'hidden' } });
  } else {
    await prisma.product.delete({ where: { id: product.id } });
  }
  revalidatePath('/merchant');
  revalidatePath('/merchants');
}
