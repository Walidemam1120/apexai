import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import ProductForm from '@/components/ProductForm';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getI18n();
  const user = await requireUser(`/seller/products/${id}`);
  if (user.sellerProfile?.status !== 'approved') {
    return <div className="card p-8 text-center text-sm text-ink-600">{t('seller_not_approved')}</div>;
  }

  const [product, categories] = await Promise.all([
    prisma.product.findFirst({
      where: { id, sellerId: user.id },
      include: { images: { orderBy: { position: 'asc' }, select: { id: true, url: true } }, variants: true },
    }),
    prisma.category.findMany({ orderBy: { nameAr: 'asc' } }),
  ]);
  if (!product) notFound();

  return (
    <div className="card p-5">
      <h2 className="section-title mb-4">{t('edit_product')}</h2>
      <ProductForm
        categories={categories}
        values={{
          id: product.id,
          titleAr: product.titleAr,
          titleEn: product.titleEn,
          description: product.description,
          categoryId: product.categoryId,
          retailPrice: product.retailPrice.toString(),
          wholesalePrice: product.wholesalePrice.toString(),
          wholesaleMinQty: product.wholesaleMinQty,
          stock: product.stock,
          sizes: [...new Set(product.variants.map((variant) => variant.size))],
          colors: [...new Set(product.variants.map((variant) => variant.color))],
          images: product.images.map((image) => ({ id: image.id, url: image.url })),
        }}
        labels={{
          titleAr: t('title_ar'),
          titleEn: t('title_en'),
          description: t('description'),
          category: t('category'),
          retailPrice: t('retail_price'),
          wholesalePrice: t('wholesale_price'),
          wholesaleMinQty: t('wholesale_min_qty'),
          stock: t('stock_qty'),
          sizes: t('sizes'),
          colors: t('colors'),
          images: t('images'),
          save: t('save'),
          cancel: t('cancel'),
          remove: t('remove'),
        }}
      />
    </div>
  );
}
