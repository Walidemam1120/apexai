'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { OrderStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getI18n } from '@/lib/i18n';
import { saveUploadedImageToDb } from '@/lib/uploads';
import { setSellerOrderStatus } from '@/lib/orders';

export type ProductState = { error?: string; ok?: boolean };

function clean(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

function csv(value: FormDataEntryValue | null): string[] {
  return clean(value)
    .split(/[,،]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function number(value: FormDataEntryValue | null): number {
  return Number(String(value ?? '').replace(/[^\d.]/g, ''));
}

export async function saveProduct(_prev: ProductState, formData: FormData): Promise<ProductState> {
  const { t } = await getI18n();
  const user = await getCurrentUser();
  if (!user || user.role !== 'seller') return { error: t('no_permission') };
  if (user.sellerProfile?.status !== 'approved') return { error: t('seller_not_approved') };

  const id = clean(formData.get('id'));
  const titleAr = clean(formData.get('titleAr'));
  const titleEn = clean(formData.get('titleEn')) || titleAr;
  const description = clean(formData.get('description'));
  const categoryId = clean(formData.get('categoryId'));
  const retailPrice = number(formData.get('retailPrice'));
  const wholesalePrice = number(formData.get('wholesalePrice'));
  const wholesaleMinQty = Math.floor(number(formData.get('wholesaleMinQty')));
  const stock = Math.floor(number(formData.get('stock')));
  const sizes = csv(formData.get('sizes'));
  const colors = csv(formData.get('colors'));

  if (!titleAr || !description || !categoryId || !sizes.length || !colors.length) {
    return { error: t('required_fields') };
  }
  if (
    !Number.isFinite(retailPrice) ||
    !Number.isFinite(wholesalePrice) ||
    retailPrice <= 0 ||
    wholesalePrice <= 0 ||
    !Number.isFinite(wholesaleMinQty) ||
    wholesaleMinQty < 1 ||
    !Number.isFinite(stock) ||
    stock < 0
  ) {
    return { error: t('required_fields') };
  }

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) return { error: t('required_fields') };

  if (id) {
    const existing = await prisma.product.findFirst({ where: { id, sellerId: user.id } });
    if (!existing) return { error: t('no_permission') };
  }

  const files = formData.getAll('images').filter((entry): entry is File => entry instanceof File && entry.size > 0);
  // Uploads live in the database, not public/uploads: the deployment
  // filesystem is read-only and does not survive between requests.
  const uploaded: { mimeType: string; data: Uint8Array<ArrayBuffer> }[] = [];
  for (const file of files.slice(0, 6)) {
    const saved = await saveUploadedImageToDb(file);
    if (!saved.ok) return { error: t('required_fields') };
    uploaded.push({ mimeType: saved.mimeType, data: saved.data });
  }

  const variants = sizes.flatMap((size, sizeIndex) =>
    colors.map((color, colorIndex) => ({
      size,
      color,
      position: sizeIndex * 10 + colorIndex,
    })),
  );

  let productId = id;
  if (id) {
    await prisma.$transaction([
      prisma.product.update({
        where: { id },
        data: {
          titleAr,
          titleEn,
          description,
          categoryId,
          retailPrice,
          wholesalePrice,
          wholesaleMinQty,
          stock,
        },
      }),
      prisma.productVariant.deleteMany({ where: { productId: id } }),
      prisma.productVariant.createMany({
        data: variants.map((variant) => ({ ...variant, productId: id })),
      }),
    ]);
  } else {
    const created = await prisma.product.create({
      data: {
        sellerId: user.id,
        categoryId,
        titleAr,
        titleEn,
        description,
        retailPrice,
        wholesalePrice,
        wholesaleMinQty,
        stock,
        status: 'active',
        variants: { create: variants },
      },
    });
    productId = created.id;
  }

  if (uploaded.length) {
    const currentImages = await prisma.productImage.count({ where: { productId } });
    for (const [index, image] of uploaded.entries()) {
      const row = await prisma.productImage.create({
        data: {
          productId,
          url: '',
          mimeType: image.mimeType,
          data: image.data,
          position: currentImages + index,
        },
      });
      await prisma.productImage.update({
        where: { id: row.id },
        data: { url: `/api/media/${row.id}` },
      });
    }
  }

  revalidatePath('/seller/products');
  revalidatePath('/');
  redirect('/seller/products?saved=1');
}

export async function deleteProduct(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'seller') return;
  const id = clean(formData.get('id'));
  const product = await prisma.product.findFirst({ where: { id, sellerId: user.id } });
  if (!product) return;

  const ordered = await prisma.orderItem.count({ where: { productId: id } });
  if (ordered > 0) {
    // Keep history intact: hide instead of deleting a product that appears in orders.
    await prisma.product.update({ where: { id }, data: { status: 'hidden' } });
  } else {
    await prisma.product.delete({ where: { id } });
  }
  revalidatePath('/seller/products');
  revalidatePath('/');
}

export async function deleteProductImage(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'seller') return;
  const imageId = clean(formData.get('imageId'));
  const image = await prisma.productImage.findUnique({
    where: { id: imageId },
    include: { product: true },
  });
  if (!image || image.product.sellerId !== user.id) return;
  await prisma.productImage.delete({ where: { id: imageId } });
  revalidatePath(`/seller/products/${image.productId}`);
}

export async function updateSellerOrder(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'seller' && user.role !== 'admin')) return;
  const sellerOrderId = clean(formData.get('sellerOrderId'));
  const next = clean(formData.get('status'));

  const sellerOrder = await prisma.sellerOrder.findUnique({ where: { id: sellerOrderId } });
  if (!sellerOrder) return;
  if (user.role === 'seller' && sellerOrder.sellerId !== user.id) return;

  if (next === 'delivered' || next === 'cancelled') {
    await setSellerOrderStatus(sellerOrderId, next as OrderStatus);
  }
  revalidatePath('/seller/orders');
  revalidatePath('/seller');
  revalidatePath('/admin/orders');
  revalidatePath(`/orders/${sellerOrder.orderId}`);
}
