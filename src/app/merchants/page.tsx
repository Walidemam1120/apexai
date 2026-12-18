import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import { getCurrentUser } from '@/lib/auth';
import { merchantStoreFor } from '@/lib/merchant';
import ProductCard from '@/components/ProductCard';
import { BoxIcon, PlusIcon, StoreIcon } from '@/components/StoreIcons';

export const dynamic = 'force-dynamic';

/** The marketplace section: products merchants listed here, beside the store's own catalogue. */
export default async function MerchantsPage() {
  const { lang, t } = await getI18n();
  const user = await getCurrentUser();
  const store = user ? await merchantStoreFor(user.id) : null;

  const [products, stores] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: 'active',
        approval: 'approved',
        seller: { sellerProfile: { is: { marketplace: true } } },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
        category: true,
        seller: { include: { sellerProfile: true } },
      },
      take: 60,
    }),
    prisma.sellerProfile.findMany({
      where: {
        marketplace: true,
        status: 'approved',
        user: { products: { some: { approval: 'approved', status: 'active' } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 24,
    }),
  ]);

  return (
    <div>
      <section className="border-b border-ink-950 bg-ink-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-9 md:py-12">
          <div className="flex items-center gap-2">
            <span className="badge bg-signal-500 text-white">{t('section_merchants')}</span>
            <span className="badge border border-white/25 text-white/80">
              {products.length} {t('products_count')}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-black leading-[1.25] tracking-tight md:text-[2.2rem]">
            {t('merchants_title')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-300">{t('merchants_sub')}</p>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-bold">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 text-white/80 hover:border-white/60"
            >
              {t('browse_retail')}
            </Link>
            <Link
              href={store ? '/merchant' : '/merchant/register'}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-ink-950"
            >
              {store ? <StoreIcon className="h-4 w-4" /> : <PlusIcon />}
              {store ? t('merchant_dashboard') : t('merchant_register_cta')}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        {stores.length > 0 && (
          <div className="mb-7">
            <h2 className="section-title">{t('merchants_stores')}</h2>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {stores.map((sellerStore) => (
                <div key={sellerStore.id} className="card flex min-w-[13rem] shrink-0 items-center gap-2.5 p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-600">
                    <StoreIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-ink-900">{sellerStore.storeName}</div>
                    <div className="truncate text-[11px] text-ink-400">{sellerStore.governorate}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">
            {t('merchants_products')}
            <span className="ms-2 text-xs font-bold text-ink-400">
              {products.length} {t('products_count')}
            </span>
          </h2>
        </div>

        {products.length === 0 ? (
          <div className="card mt-5 flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-100 text-ink-400">
              <BoxIcon />
            </span>
            <p className="text-sm font-bold text-ink-800">{t('merchants_empty')}</p>
            <p className="text-xs text-ink-500">{t('merchants_empty_hint')}</p>
            <Link href={store ? '/merchant/products/new' : '/merchant/register'} className="btn-primary btn-sm mt-3">
              {store ? t('merchant_add_product') : t('merchant_register_cta')}
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} lang={lang} t={t} mode="retail" />
            ))}
          </div>
        )}

        <p className="mt-6 text-[11px] leading-relaxed text-ink-400">
          {pick(lang, 'كل منتج في القسم ده معروض من تاجر مستقل، وبيتنشر بعد موافقة إدارة المتجر.', 'Every product here is listed by an independent merchant and is published after the store reviews it.')}
        </p>
      </section>
    </div>
  );
}
