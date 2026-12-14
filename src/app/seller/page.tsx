import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { money } from '@/lib/money';
import { requireUser } from '@/lib/auth';
import { sellerBalance } from '@/lib/orders';
import StatusBadge from '@/components/StatusBadge';

export default async function SellerDashboard() {
  const { lang, t } = await getI18n();
  const user = await requireUser('/seller');

  const [balance, productsCount, recent] = await Promise.all([
    sellerBalance(user.id),
    prisma.product.count({ where: { sellerId: user.id } }),
    prisma.sellerOrder.findMany({
      where: { sellerId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: { order: true, items: true },
    }),
  ]);

  const cards = [
    { label: t('balance'), value: money(balance.balance, lang), hint: t('balance_note'), tone: 'text-emerald-700' },
    { label: t('pending_net'), value: money(balance.pendingNet, lang), hint: `${balance.openCount} ${t('open_orders')}`, tone: 'text-ink-900' },
    { label: t('orders_count'), value: String(balance.deliveredCount + balance.openCount), hint: t('seller_orders'), tone: 'text-ink-900' },
    { label: t('products_total'), value: String(productsCount), hint: t('seller_products'), tone: 'text-ink-900' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card p-4">
            <div className="text-[11px] font-bold text-ink-400">{card.label}</div>
            <div className={`mt-1 text-xl font-black ${card.tone}`}>{card.value}</div>
            <div className="mt-1 text-[11px] text-ink-400">{card.hint}</div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
          <h2 className="text-sm font-extrabold text-ink-900">{t('seller_orders')}</h2>
          <Link href="/seller/orders" className="text-xs font-bold text-signal-600 hover:underline">
            {t('view_all')}
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-400">{t('no_orders')}</p>
        ) : (
          <table className="w-full">
            <thead className="bg-ink-50/60">
              <tr>
                <th className="th">{t('seller_part')}</th>
                <th className="th">{t('subtotal')}</th>
                <th className="th">{t('seller_net')}</th>
                <th className="th">{t('status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {recent.map((sellerOrder) => (
                <tr key={sellerOrder.id}>
                  <td className="td">
                    <Link href={`/orders/${sellerOrder.orderId}`} className="font-bold text-ink-900 hover:underline">
                      #{sellerOrder.id.slice(-6).toUpperCase()}
                    </Link>
                    <div className="text-[11px] text-ink-400">{sellerOrder.items.length} {t('pieces')}</div>
                  </td>
                  <td className="td">{money(sellerOrder.subtotal, lang)}</td>
                  <td className="td font-bold text-emerald-700">{money(sellerOrder.sellerNet, lang)}</td>
                  <td className="td">
                    <StatusBadge status={sellerOrder.status} t={t} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
