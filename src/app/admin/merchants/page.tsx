import { prisma } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { getI18n, pick } from '@/lib/i18n';
import { money, percent } from '@/lib/money';
import { reviewMerchantProduct } from '@/app/actions/admin';
import StatusBadge from '@/components/StatusBadge';
import { BoxIcon, CheckIcon, StoreIcon } from '@/components/StoreIcons';

export const dynamic = 'force-dynamic';

export default async function AdminMerchantsPage() {
  // The layout also guards this page, but a layout and a page render in
  // parallel: without this line the page can stream its data before the
  // layout's redirect is applied.
  await requireRole('admin', '/admin');
  const { lang, t } = await getI18n();

  const [pending, reviewed, stores] = await Promise.all([
    prisma.product.findMany({
      where: { approval: 'pending', seller: { sellerProfile: { is: { marketplace: true } } } },
      orderBy: { createdAt: 'asc' },
      include: { images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } }, seller: { include: { sellerProfile: true } } },
    }),
    prisma.product.findMany({
      where: { approval: { in: ['approved', 'rejected'] }, seller: { sellerProfile: { is: { marketplace: true } } } },
      orderBy: { reviewedAt: 'desc' },
      take: 40,
      include: { images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } }, seller: { include: { sellerProfile: true } } },
    }),
    prisma.sellerProfile.findMany({
      where: { marketplace: true },
      orderBy: { createdAt: 'desc' },
      include: { user: { include: { _count: { select: { products: true } } } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
          <h2 className="text-sm font-extrabold text-ink-900">
            {t('admin_pending_products')}
            {pending.length > 0 && (
              <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">
                {pending.length}
              </span>
            )}
          </h2>
        </div>

        {pending.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-400">{t('admin_no_pending_products')}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {pending.map((product) => (
              <li key={product.id} className="px-4 py-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-ink-100">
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
                    <div className="text-sm font-bold text-ink-900">{pick(lang, product.titleAr, product.titleEn)}</div>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-500">{product.description}</p>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-500">
                      <span className="font-bold text-ink-800">{money(product.retailPrice, lang)}</span>
                      <span>
                        {t('merchant_stock')}: {product.stock}
                      </span>
                      <span>
                        {t('seller_label')}: {product.seller.sellerProfile?.storeName}
                      </span>
                      <span>
                        {t('merchant_commission')}: {percent(product.commissionRate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <form action={reviewMerchantProduct}>
                    <input type="hidden" name="id" value={product.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <button type="submit" className="btn-primary btn-sm inline-flex items-center gap-1.5">
                      <CheckIcon />
                      {t('approve')}
                    </button>
                  </form>
                  <form action={reviewMerchantProduct} className="flex flex-1 items-end gap-2">
                    <input type="hidden" name="id" value={product.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <input
                      name="note"
                      className="input min-w-0 flex-1 py-1.5 text-xs"
                      placeholder={t('merchant_reject_reason')}
                      maxLength={300}
                      aria-label={t('merchant_reject_reason')}
                    />
                    <button type="submit" className="btn-ghost btn-sm shrink-0 text-rose-600">
                      {t('reject')}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ink-100 px-4 py-3">
          <h2 className="text-sm font-extrabold text-ink-900">{t('admin_merchants')}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50/60">
              <tr>
                <th className="th">{t('store')}</th>
                <th className="th">{t('name')}</th>
                <th className="th">{t('merchant_contact_phone')}</th>
                <th className="th">{t('merchant_governorate')}</th>
                <th className="th">{t('products_total')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {stores.map((store) => (
                <tr key={store.id}>
                  <td className="td font-bold text-ink-900">
                    <span className="inline-flex items-center gap-1.5">
                      <StoreIcon className="h-4 w-4 text-ink-400" />
                      {store.storeName}
                    </span>
                  </td>
                  <td className="td text-xs">{store.user.name}</td>
                  <td className="td text-xs" dir="ltr">
                    {store.contactPhone ?? '—'}
                  </td>
                  <td className="td text-xs">{store.governorate ?? '—'}</td>
                  <td className="td text-xs">{store.user._count.products}</td>
                </tr>
              ))}
              {stores.length === 0 && (
                <tr>
                  <td className="td text-center text-xs text-ink-400" colSpan={5}>
                    {t('admin_no_merchants')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-ink-100 px-4 py-3">
          <h2 className="text-sm font-extrabold text-ink-900">{t('admin_reviewed_products')}</h2>
        </div>
        {reviewed.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-400">—</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {reviewed.map((product) => (
              <li key={product.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-ink-100">
                  {product.images[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-ink-900">
                    {pick(lang, product.titleAr, product.titleEn)}
                  </div>
                  <div className="text-[11px] text-ink-400">
                    {product.seller.sellerProfile?.storeName} · {money(product.retailPrice, lang)}
                  </div>
                </div>
                <StatusBadge status={product.approval} t={t} />
                <form action={reviewMerchantProduct}>
                  <input type="hidden" name="id" value={product.id} />
                  <input type="hidden" name="decision" value={product.approval === 'approved' ? 'rejected' : 'approved'} />
                  <button type="submit" className="btn-ghost btn-sm">
                    {product.approval === 'approved' ? t('merchant_unpublish') : t('approve')}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
