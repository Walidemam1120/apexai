import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import { isPricePending, money } from '@/lib/money';
import { isCheckoutHeld } from '@/lib/pi-mode';
import { getCurrentUser } from '@/lib/auth';
import { localizeDescription, localizeStoreName } from '@/lib/seed-content';
import AddToCartForm from './AddToCartForm';
import type { StoreMode } from './ProductCard';

export default async function ProductView({ id, mode }: { id: string; mode: StoreMode }) {
  const { lang, t } = await getI18n();
  const base = mode === 'wholesale' ? '/wholesale' : '';

  const product = await prisma.product.findFirst({
    where: { id, status: 'active' },
    include: {
      images: { orderBy: { position: 'asc' }, select: { id: true, url: true } },
      variants: { orderBy: { position: 'asc' } },
      category: true,
      seller: { include: { sellerProfile: true } },
    },
  });
  if (!product) notFound();

  // A merchant product exists for its owner and the admins before it is
  // approved; everyone else gets the same 404 as a product that is not there.
  if (product.approval !== 'approved') {
    const viewer = await getCurrentUser();
    const allowed = viewer && (viewer.id === product.sellerId || viewer.role === 'admin');
    if (!allowed) notFound();
  }

  const sizes = [...new Set(product.variants.map((variant) => variant.size))];
  const colors = [...new Set(product.variants.map((variant) => variant.color))];
  const title = pick(lang, product.titleAr, product.titleEn);
  const primaryPrice = mode === 'wholesale' ? product.wholesalePrice : product.retailPrice;
  const pending = isPricePending(primaryPrice);
  const demoPrices = isCheckoutHeld();
  // No wholesale price yet: the chip and the order form must show the retail
  // price, which is what the server charges until a wholesale price is set.
  const wholesalePending = isPricePending(product.wholesalePrice);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-400">
        <Link href={base || '/'} className="hover:text-ink-900">
          {mode === 'wholesale' ? t('section_wholesale') : t('section_retail')}
        </Link>
        <span>/</span>
        <Link href={`${base}/?cat=${product.category.slug}`} className="hover:text-ink-900">
          {pick(lang, product.category.nameAr, product.category.nameEn)}
        </Link>
        <span>/</span>
        <span className="text-ink-600">{title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="card aspect-[4/5] overflow-hidden">
            {product.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.images[0].url} alt={title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-ink-100 text-2xl font-black text-ink-300">
                apexai
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.slice(1, 5).map((image) => (
                <div key={image.id} className="card aspect-square overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge bg-ink-100 text-ink-600">
                {pick(lang, product.category.nameAr, product.category.nameEn)}
              </span>
              <span className="badge bg-signal-50 text-signal-700">
                {mode === 'wholesale' ? t('wholesale_store_title') : t('retail_store_title')}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-black leading-snug text-ink-900">{title}</h1>
            <p className="mt-1 text-[11px] font-semibold text-ink-400">
              {t('seller_label')}: {localizeStoreName(lang, product.seller.sellerProfile?.storeName)}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-500">
              {localizeDescription(lang, product.description, product.images[0]?.url)}
            </p>
          </div>

          <div className="card divide-y divide-ink-100">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-xs font-bold text-ink-500">
                {mode === 'wholesale' ? t('wholesale') : t('retail')}
              </span>
              {pending ? (
                <span className="badge bg-signal-50 text-signal-700">{t('price_pending')}</span>
              ) : (
                <span className="flex items-center gap-2">
                  {demoPrices && (
                    <span className="rounded-full bg-signal-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-signal-700">
                      {t('demo_prices_title')}
                    </span>
                  )}
                  <span className="text-lg font-extrabold text-ink-900">{money(primaryPrice, lang)}</span>
                </span>
              )}
            </div>
            {mode === 'wholesale' && (
              <div className="flex items-center justify-between bg-ink-50 px-4 py-3">
                <div>
                  <div className="text-xs font-bold text-ink-600">{t('min_order_qty')}</div>
                  <div className="text-[11px] text-ink-400">{t('wholesale_store_sub')}</div>
                </div>
                <span className="text-lg font-extrabold text-ink-900">
                  {product.wholesaleMinQty} {t('pieces')}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-xs font-bold text-ink-500">{t('stock')}</span>
              <span className="text-sm font-bold text-ink-900">
                {product.stock} {t('pieces')}
              </span>
            </div>
          </div>

          {pending ? (
            <div className="rounded-xl border border-signal-200 bg-signal-50 px-4 py-3 text-sm font-semibold text-signal-700">
              {t('price_pending_note')}
            </div>
          ) : (
          <AddToCartForm
            productId={product.id}
            sizes={sizes}
            colors={colors}
            stock={product.stock}
            retailLabel={money(product.retailPrice, lang)}
            wholesaleLabel={money(wholesalePending ? product.retailPrice : product.wholesalePrice, lang)}
            wholesaleMinQty={product.wholesaleMinQty}
            mode={mode}
            labels={{
              size: t('size'),
              color: t('color'),
              qty: t('qty'),
              add: t('add_to_cart'),
              added: t('added'),
              cart: t('nav_cart'),
              wholesaleNote: '',
              outOfStock: t('out_of_stock'),
              minQty: t('min_order_qty'),
            }}
          />
          )}
          {demoPrices && (
            <p className="rounded-xl bg-ink-50 px-3.5 py-2.5 text-[11px] font-semibold leading-relaxed text-ink-600">
              {t('demo_price_note')}
            </p>
          )}
          <p className="text-[11px] text-ink-400">{t('pricing_note')}</p>
        </div>
      </div>
    </div>
  );
}
