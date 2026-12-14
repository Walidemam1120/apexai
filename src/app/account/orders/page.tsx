import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { money } from '@/lib/money';
import { requireUser } from '@/lib/auth';
import StatusBadge from '@/components/StatusBadge';

export default async function AccountOrdersPage() {
  const { lang, t } = await getI18n();
  const user = await requireUser('/account/orders');

  const orders = await prisma.order.findMany({
    where: { customerId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { sellerOrders: true },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="section-title">{t('nav_orders')}</h1>
      {orders.length === 0 ? (
        <div className="card mt-5 p-10 text-center">
          <p className="text-sm text-ink-500">{t('no_orders')}</p>
          <Link href="/" className="btn-primary mt-5">
            {t('cart_continue')}
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`} className="card flex items-center justify-between gap-3 p-4 hover:shadow-lg">
              <div>
                <div className="text-sm font-extrabold text-ink-900">
                  <span dir="ltr">#{order.id.slice(-8).toUpperCase()}</span>
                </div>
                <div className="text-[11px] text-ink-400">
                  {order.createdAt.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')} · {order.sellerOrders.length}{' '}
                  {t('seller_part')}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={order.status} t={t} />
                <span className="text-sm font-black text-ink-900">{money(order.total, lang)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
