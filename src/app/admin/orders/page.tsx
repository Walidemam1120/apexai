import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { money, percent } from '@/lib/money';
import { updateOrderStatus } from '@/app/actions/admin';
import StatusBadge from '@/components/StatusBadge';

export default async function AdminOrdersPage() {
  // The layout also guards this page, but a layout and a page render in
  // parallel: without this line the page can stream its data before the
  // layout's redirect is applied.
  await requireRole('admin', '/admin');
  const { lang, t } = await getI18n();
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    include: { customer: true, sellerOrders: true },
  });

  const statuses = ['pending', 'confirmed', 'delivered', 'cancelled'] as const;
  const statusLabel = (status: string) =>
    status === 'pending'
      ? t('status_pending')
      : status === 'confirmed'
        ? t('status_confirmed')
        : status === 'delivered'
          ? t('status_delivered')
          : t('status_cancelled');

  return (
    <div className="card overflow-x-auto">
      <table className="w-full">
        <thead className="bg-ink-50/60">
          <tr>
            <th className="th">{t('order_number')}</th>
            <th className="th">{t('customers')}</th>
            <th className="th">{t('seller_part')}</th>
            <th className="th">{t('total')}</th>
            <th className="th">{t('commission')}</th>
            <th className="th">{t('status')}</th>
            <th className="th">{t('action')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {orders.map((order) => {
            const commission = order.sellerOrders.reduce(
              (sum, sellerOrder) => sum + Number(sellerOrder.commissionAmount),
              0,
            );
            const rate = order.sellerOrders[0]?.commissionRate;
            return (
              <tr key={order.id}>
                <td className="td">
                  <Link href={`/orders/${order.id}`} className="font-bold text-ink-900 hover:underline">
                    <span dir="ltr">#{order.id.slice(-8).toUpperCase()}</span>
                  </Link>
                  <div className="text-[11px] text-ink-400">
                    {order.createdAt.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
                  </div>
                </td>
                <td className="td text-xs">{order.customer.name}</td>
                <td className="td text-xs">{order.sellerOrders.length}</td>
                <td className="td font-bold">{money(order.total, lang)}</td>
                <td className="td text-xs">
                  {money(commission, lang)}
                  {rate && <div className="text-[11px] text-ink-400">{percent(rate)}</div>}
                </td>
                <td className="td">
                  <StatusBadge status={order.status} t={t} />
                </td>
                <td className="td">
                  <form action={updateOrderStatus} className="flex items-center gap-1.5">
                    <input type="hidden" name="orderId" value={order.id} />
                    <select name="status" defaultValue={order.status} className="rounded-lg border border-ink-200 px-2 py-1.5 text-xs">
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn-ghost btn-sm">
                      {t('save')}
                    </button>
                  </form>
                </td>
              </tr>
            );
          })}
          {orders.length === 0 && (
            <tr>
              <td className="td text-center text-xs text-ink-400" colSpan={7}>
                {t('no_orders')}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
