import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { money, percent } from '@/lib/money';
import { requireUser } from '@/lib/auth';
import { updateSellerOrder } from '@/app/actions/seller';
import StatusBadge from '@/components/StatusBadge';

export default async function SellerOrdersPage() {
  const { lang, t } = await getI18n();
  const user = await requireUser('/seller/orders');

  const sellerOrders = await prisma.sellerOrder.findMany({
    where: { sellerId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { items: true, order: true },
  });

  return (
    <div className="space-y-4">
      <h2 className="section-title">{t('seller_orders')}</h2>
      {sellerOrders.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink-400">{t('no_orders')}</div>
      ) : (
        <div className="space-y-3">
          {sellerOrders.map((sellerOrder) => (
            <div key={sellerOrder.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 bg-ink-50/60 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Link href={`/orders/${sellerOrder.orderId}`} className="text-xs font-extrabold text-ink-900 hover:underline">
                    <span dir="ltr">#{sellerOrder.orderId.slice(-8).toUpperCase()}</span>
                  </Link>
                  <StatusBadge status={sellerOrder.status} t={t} />
                </div>
                <span className="text-[11px] text-ink-400">
                  {sellerOrder.createdAt.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
                </span>
              </div>
              <div className="divide-y divide-ink-100">
                {sellerOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-2">
                    <div className="text-xs text-ink-700">
                      {item.productTitle}
                      <span className="ms-1 text-ink-400">
                        ({item.size} · {item.color} · {item.qty})
                      </span>
                      {item.priceType === 'wholesale' && (
                        <span className="ms-1 font-bold text-emerald-600">{t('wholesale')}</span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-ink-900">{money(item.lineTotal, lang)}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 px-4 py-3">
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-ink-400">{t('subtotal')}: </span>
                    <span className="font-bold text-ink-900">{money(sellerOrder.subtotal, lang)}</span>
                  </div>
                  <div>
                    <span className="text-ink-400">
                      {t('commission')} ({percent(sellerOrder.commissionRate)}):{' '}
                    </span>
                    <span className="font-bold text-ink-900">{money(sellerOrder.commissionAmount, lang)}</span>
                  </div>
                  <div>
                    <span className="text-ink-400">{t('seller_net')}: </span>
                    <span className="font-bold text-emerald-700">{money(sellerOrder.sellerNet, lang)}</span>
                  </div>
                </div>
                {(sellerOrder.status === 'pending' || sellerOrder.status === 'confirmed') && (
                  <div className="flex gap-2">
                    <form action={updateSellerOrder}>
                      <input type="hidden" name="sellerOrderId" value={sellerOrder.id} />
                      <input type="hidden" name="status" value="delivered" />
                      <button type="submit" className="btn-primary btn-sm">
                        {t('mark_delivered')}
                      </button>
                    </form>
                    <form action={updateSellerOrder}>
                      <input type="hidden" name="sellerOrderId" value={sellerOrder.id} />
                      <input type="hidden" name="status" value="cancelled" />
                      <button type="submit" className="btn-ghost btn-sm text-rose-600">
                        {t('mark_cancelled')}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
