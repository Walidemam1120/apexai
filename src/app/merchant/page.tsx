import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import { money } from '@/lib/money';
import { requireUser } from '@/lib/auth';
import { merchantStoreFor } from '@/lib/merchant';
import { getCommissionRate } from '@/lib/settings';
import { percent } from '@/lib/money';
import { deleteMerchantProduct, toggleMerchantProduct } from '@/app/actions/merchant';
import StatusBadge from '@/components/StatusBadge';
import { BoxIcon, CheckIcon, ClockIcon, PlusIcon, StoreIcon } from '@/components/StoreIcons';

export default async function MerchantDashboard({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; welcome?: string }>;
}) {
  const { saved, welcome } = await searchParams;
  const { lang, t } = await getI18n();
  const user = await requireUser('/merchant');
  const store = await merchantStoreFor(user.id);

  if (!store) {
    return (
      <div className="card p-6 md:p-8">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-950 text-white">
            <StoreIcon />
          </span>
          <div>
            <h2 className="text-lg font-black text-ink-900">{t('merchant_intro_title')}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-500">{t('merchant_intro_sub')}</p>
          </div>
        </div>
        <ol className="mt-5 space-y-2 text-sm text-ink-600">
          {[t('merchant_step_1'), t('merchant_step_2'), t('merchant_step_3')].map((step, index) => (
            <li key={step} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-100 text-[11px] font-black text-ink-700">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <Link href="/merchant/register" className="btn-primary mt-6 w-full sm:w-auto">
          <StoreIcon className="h-4 w-4" />
          {t('merchant_register_cta')}
        </Link>
      </div>
    );
  }

  const [products, commissionRate] = await Promise.all([
    prisma.product.findMany({
      where: { sellerId: user.id },
      orderBy: { createdAt: 'desc' },
      include: { images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } }, category: true },
    }),
    getCommissionRate(),
  ]);

  const pending = products.filter((product) => product.approval === 'pending').length;
  const published = products.filter((product) => product.approval === 'approved' && product.status === 'active').length;

  const cards = [
    { label: t('merchant_products_total'), value: String(products.length), icon: <BoxIcon /> },
    { label: t('merchant_pending_count'), value: String(pending), icon: <ClockIcon /> },
    { label: t('merchant_published_count'), value: String(published), icon: <CheckIcon /> },
  ];

  return (
    <div className="space-y-5">
      {welcome && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          {t('merchant_welcome')}
        </div>
      )}
      {saved && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          {t('merchant_saved')}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="card flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-ink-700">
              {card.icon}
            </span>
            <div>
              <div className="text-[11px] font-bold text-ink-400">{card.label}</div>
              <div className="text-xl font-black text-ink-900">{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-ink-400">{t('merchant_store')}</div>
            <div className="text-sm font-bold text-ink-900">{store.storeName}</div>
            {store.description && <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-500">{store.description}</p>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-500">
              {store.governorate && <span>{store.governorate}</span>}
              {store.contactPhone && (
                <span dir="ltr" className="font-semibold">
                  {store.contactPhone}
                </span>
              )}
              <span>
                {t('merchant_commission')}: {percent(commissionRate)}
              </span>
            </div>
          </div>
          <Link href="/merchant/products/new" className="btn-primary btn-sm shrink-0">
            <PlusIcon />
            {t('merchant_add_product')}
          </Link>
        </div>
        <p className="mt-3 rounded-xl bg-ink-50 px-3 py-2 text-[11px] leading-relaxed text-ink-500">
          {t('merchant_commission_note')}
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
          <h2 className="text-sm font-extrabold text-ink-900">{t('merchant_my_products')}</h2>
          <Link href="/merchants" className="text-xs font-bold text-signal-600 hover:underline">
            {t('merchant_view_public')}
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-100 text-ink-400">
              <BoxIcon />
            </span>
            <p className="text-sm font-bold text-ink-800">{t('merchant_none_yet')}</p>
            <p className="text-xs text-ink-500">{t('merchant_none_hint')}</p>
            <Link href="/merchant/products/new" className="btn-primary btn-sm mt-3">
              <PlusIcon />
              {t('merchant_add_product')}
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {products.map((product) => (
              <li key={product.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-ink-100">
                  {product.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-ink-300">
                      <BoxIcon />
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-ink-900">
                      {pick(lang, product.titleAr, product.titleEn)}
                    </span>
                    <StatusBadge status={product.approval} t={t} />
                    {product.status === 'hidden' && (
                      <span className="badge bg-ink-100 text-ink-600 ring-1 ring-ink-200">{t('merchant_paused')}</span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ink-400">
                    <span className="font-bold text-ink-700">{money(product.retailPrice, lang)}</span>
                    <span>
                      {t('merchant_stock')}: {product.stock}
                    </span>
                    <span>{pick(lang, product.category.nameAr, product.category.nameEn)}</span>
                  </div>
                  {product.approval === 'rejected' && product.reviewNote && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">
                      {t('merchant_reject_note')}: {product.reviewNote}
                    </p>
                  )}
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <Link href={`/merchant/products/${product.id}`} className="btn-ghost btn-sm flex-1 sm:flex-none">
                    {t('merchant_edit')}
                  </Link>
                  <form action={toggleMerchantProduct} className="flex-1 sm:flex-none">
                    <input type="hidden" name="id" value={product.id} />
                    <button type="submit" className="btn-ghost btn-sm w-full">
                      {product.status === 'active' ? t('merchant_pause') : t('merchant_resume')}
                    </button>
                  </form>
                  <form action={deleteMerchantProduct}>
                    <input type="hidden" name="id" value={product.id} />
                    <button type="submit" className="btn-ghost btn-sm text-rose-600">
                      {t('merchant_delete')}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
