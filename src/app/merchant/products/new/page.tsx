import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireMerchant } from '@/lib/merchant';
import MerchantProductForm from '@/components/MerchantProductForm';

export default async function NewMerchantProductPage() {
  const { t } = await getI18n();
  await requireMerchant('/merchant/products/new');
  const categories = await prisma.category.findMany({ orderBy: { nameAr: 'asc' } });

  return (
    <div className="card p-5">
      <h2 className="section-title mb-4">{t('merchant_add_product')}</h2>
      <MerchantProductForm
        categories={categories}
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
