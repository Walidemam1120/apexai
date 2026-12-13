import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import ProductForm from '@/components/ProductForm';

export default async function NewProductPage() {
  const { t } = await getI18n();
  const user = await requireUser('/seller/products/new');
  if (user.sellerProfile?.status !== 'approved') {
    return <div className="card p-8 text-center text-sm text-ink-600">{t('seller_not_approved')}</div>;
  }
  const categories = await prisma.category.findMany({ orderBy: { nameAr: 'asc' } });

  return (
    <div className="card p-5">
      <h2 className="section-title mb-4">{t('new_product')}</h2>
      <ProductForm
        categories={categories}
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
