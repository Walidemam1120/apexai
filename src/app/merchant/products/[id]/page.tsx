import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireMerchant } from '@/lib/merchant';
import { egpPerPi } from '@/lib/pi-mode';
import MerchantProductForm from '@/components/MerchantProductForm';

export default async function EditMerchantProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getI18n();
  const { user } = await requireMerchant(`/merchant/products/${id}`);

  const [product, categories] = await Promise.all([
    prisma.product.findFirst({
      where: { id, sellerId: user.id },
      include: { images: { orderBy: { position: 'asc' }, select: { id: true, url: true } } },
    }),
    prisma.category.findMany({ orderBy: { nameAr: 'asc' } }),
  ]);
  if (!product) notFound();

  return (
    <div className="card p-5">
      <h2 className="section-title mb-4">{t('merchant_edit')}</h2>
      <MerchantProductForm
        categories={categories}
        values={{
          id: product.id,
          name: product.titleAr,
          description: product.description,
          categoryId: product.categoryId,
          pricePi: String(Math.max(1, Math.round(Number(product.retailPrice) / egpPerPi()))),
          stock: product.stock,
          imageUrl: product.images[0]?.url ?? null,
        }}
        labels={{
          name: t('merchant_product_name'),
          namePlaceholder: t('merchant_product_name_placeholder'),
          description: t('description'),
          descriptionPlaceholder: t('merchant_product_description_placeholder'),
          category: t('category'),
          categoryPlaceholder: t('merchant_category_placeholder'),
          pricePi: t('merchant_price_pi'),
          priceHint: t('merchant_price_hint'),
          stock: t('merchant_stock'),
          image: t('merchant_image'),
          imageHint: t('merchant_image_hint'),
          save: t('save'),
          cancel: t('cancel'),
          currentImage: t('merchant_current_image'),
        }}
      />
    </div>
  );
}
