import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { money } from '@/lib/money';
import { getCommissionRate } from '@/lib/settings';
import { percent } from '@/lib/money';
import StatusBadge from '@/components/StatusBadge';

export default async function AdminDashboard() {
  // The layout also guards this page, but a layout and a page render in
  // parallel: without this line the page can stream its data before the
  // layout's redirect is applied.
  await requireRole('admin', '/admin');
  const { lang, t } = await getI18n();
  const commissionRate = await getCommissionRate();

  const [sales, commission, openOrders, customers, sellers, recentOrders, pendingSellers, pendingProducts] = await Promise.all([
    prisma.order.aggregate({ where: { status: { not: 'cancelled' } }, _sum: { total: true }, _count: true }),
    prisma.sellerOrder.aggregate({ where: { status: { not: 'cancelled' } }, _sum: { commissionAmount: true } }),
    prisma.order.count({ where: { status: { in: ['pending', 'confirmed'] } } }),
    prisma.user.count({ where: { role: 'customer' } }),
    prisma.sellerProfile.count(),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { customer: true, sellerOrders: true } }),
    prisma.sellerProfile.count({ where: { status: 'pending' } }),
    prisma.product.count({
      where: { approval: 'pending', seller: { sellerProfile: { is: { marketplace: true } } } },
    }),
  ]);

  const cards = [
    { label: t('total_sales'), value: money(sales._sum.total ?? 0, lang), hint: `${sales._count} ${t('admin_orders')}` },
    { label: t('total_commission'), value: money(commission._sum.commissionAmount ?? 0, lang), hint: `${t('commission_rate')}: ${percent(commissionRate)}` },
    { label: t('open_orders'), value: String(openOrders), hint: t('admin_orders') },
    { label: t('customers'), value: String(customers), hint: `${sellers} ${t('sellers')}` },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card p-4">
            <div className="text-[11px] font-bold text-ink-400">{card.label}</div>
            <div className="mt-1 text-xl font-black text-ink-900">{card.value}</div>
            <div className="mt-1 text-[11px] text-ink-400">{card.hint}</div>
          </div>
        ))}
      </div>

      {pendingProducts > 0 && (
        <div className="rounded-2xl border border-signal-200 bg-signal-50 px-4 py-3 text-sm font-bold text-signal-800">
          {pendingProducts} {t('admin_pending_merchants')} ·{' '}
          <Link href="/admin/merchants" className="underline">
            {t('view_all')}
          </Link>
        </div>
      )}

      {pendingSellers > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
          {pendingSellers} {t('admin_sellers')} ·{' '}
          <Link href="/admin/sellers" className="underline">
            {t('view_all')}
          </Link>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
          <h2 className="text-sm font-extrabold text-ink-900">{t('admin_orders')}</h2>
          <Link href="/admin/orders" className="text-xs font-bold text-signal-600 hover:underline">
            {t('view_all')}
          </Link>
        </div>
        <table className="w-full">
          <thead className="bg-ink-50/60">
            <tr>
              <th className="th">{t('order_number')}</th>
              <th className="th">{t('customers')}</th>
              <th className="th">{t('total')}</th>
              <th className="th">{t('status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {recentOrders.map((order) => (
              <tr key={order.id}>
                <td className="td">
                  <Link href={`/orders/${order.id}`} className="font-bold text-ink-900 hover:underline">
                    <span dir="ltr">#{order.id.slice(-8).toUpperCase()}</span>
                  </Link>
                </td>
                <td className="td text-xs">{order.customer.name}</td>
                <td className="td font-bold">{money(order.total, lang)}</td>
                <td className="td">
                  <StatusBadge status={order.status} t={t} />
                </td>
              </tr>
            ))}
            {recentOrders.length === 0 && (
              <tr>
                <td className="td text-center text-xs text-ink-400" colSpan={4}>
                  {t('no_orders')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
