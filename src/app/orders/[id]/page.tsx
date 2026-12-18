import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import { money, percent } from '@/lib/money';
import { requireUser } from '@/lib/auth';
import { piConfig } from '@/lib/pi';
import { isCheckoutHeld, isPiOnly } from '@/lib/pi-mode';
import { localizeStoreName } from '@/lib/seed-content';
import StatusBadge from '@/components/StatusBadge';
import PiPayButton from '@/components/PiPayButton';

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const { created } = await searchParams;
  const { lang, t } = await getI18n();
  const user = await requireUser(`/orders/${id}`);

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      sellerOrders: {
        include: {
          seller: { include: { sellerProfile: true } },
          items: true,
        },
      },
    },
  });
  if (!order) notFound();

  const isOwner = order.customerId === user.id;
  const isAdmin = user.role === 'admin';
  const isSellerInOrder = order.sellerOrders.some((sellerOrder) => sellerOrder.sellerId === user.id);
  if (!isOwner && !isAdmin && !isSellerInOrder) notFound();

  const visibleSellerOrders = isSellerInOrder && !isAdmin && !isOwner
    ? order.sellerOrders.filter((sellerOrder) => sellerOrder.sellerId === user.id)
    : order.sellerOrders;

  const pi = piConfig();
  const piOnly = isPiOnly();
  // The charged amount is the one snapshotted on the order when it was created,
  // so a later change of the EGP->Pi rate never moves an existing order.
  // No fallback amount: an order without a valid piAmount snapshot cannot be
  // paid at all, and while checkout is held existing orders cannot be paid
  // either (the payment endpoints enforce the same rules server-side).
  const snapshotAmount = order.piAmount ? Number(order.piAmount) : NaN;
  const payAmount = Number.isFinite(snapshotAmount) && snapshotAmount > 0 ? order.piAmount!.toString() : null;
  const checkoutHeld = isCheckoutHeld();
  const canPayWithPi =
    pi.enabled &&
    isOwner &&
    payAmount !== null &&
    !checkoutHeld &&
    !order.paidAt &&
    order.status !== 'cancelled' &&
    order.status !== 'delivered';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {created && (
        <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          ✓ {t('order_created')}
        </div>
      )}

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold text-ink-400">{t('order_number')}</div>
            <div className="text-lg font-black tracking-tight text-ink-900">
              <span dir="ltr">#{order.id.slice(-8).toUpperCase()}</span>
            </div>
            <div className="mt-1 text-[11px] text-ink-400">
              {t('date')}: {order.createdAt.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge status={order.status} t={t} />
            <div className="text-end">
              <div className="text-[11px] font-bold text-ink-400">{t('total')}</div>
              <div className="text-xl font-black text-ink-900">{money(order.total, lang)}</div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-ink-100 pt-4 text-sm sm:grid-cols-2">
          <div>
            <div className="text-[11px] font-bold text-ink-400">{t('address')}</div>
            <div className="mt-0.5 text-ink-800">{order.address}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-ink-400">{t('phone')}</div>
            <div className="mt-0.5 text-ink-800">{order.phone}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-ink-400">{t('payment_method')}</div>
            <div className="mt-0.5 text-ink-800">
              {order.paymentMethod === 'pi' || piOnly ? t('pi_payment') : t('cod')}
            </div>
            {order.paidAt && (
              <div className="mt-0.5 text-[11px] font-bold text-emerald-700">
                {t('pi_paid_at')} · {order.paidAt.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
              </div>
            )}
          </div>
          <div>
            <div className="text-[11px] font-bold text-ink-400">{t('customer_name')}</div>
            <div className="mt-0.5 text-ink-800">{order.customer.name}</div>
          </div>
        </div>
      </div>

      {checkoutHeld && isOwner && !order.paidAt && order.status !== 'cancelled' && order.status !== 'delivered' && (
        <div className="card mt-5 p-5">
          <h2 className="text-sm font-extrabold text-ink-900">{t('pi_payment')}</h2>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-400">{t('checkout_held')}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-400">{t('checkout_held_hint')}</p>
        </div>
      )}

      {canPayWithPi && payAmount && (
        <div className="card mt-5 p-5">
          <h2 className="text-sm font-extrabold text-ink-900">{t('pi_payment')}</h2>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
            {piOnly ? t('pi_only_pay_note') : t('pi_pay_note')}
          </p>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-ink-50 px-3.5 py-2.5 text-sm font-bold text-ink-800">
            <span>{t('pi_payment')}</span>
            <span>{payAmount} π</span>
          </div>
          <div className="mt-3">
            {user.piUid ? (
              <PiPayButton
                orderId={order.id}
                amount={payAmount}
                sandbox={pi.sandbox}
                labels={{
                  cta: piOnly ? t('pi_pay_cta_pi') : t('pi_pay_cta'),
                  working: t('pi_pay_working'),
                  error: t('pi_pay_error'),
                  cancelled: t('pi_pay_cancelled'),
                  memo: `${t('brand')} order #${order.id.slice(-8).toUpperCase()}${piOnly ? '' : ' (Testnet)'}`,
                  hint: t('pi_browser_hint'),
                  loginRequired: t('pi_pay_error_login'),
                  keyIssue: t('pi_pay_error_key'),
                  mismatch: t('pi_pay_error_mismatch'),
                  pinet: t('pi_pay_pinet'),
                }}
              />
            ) : (
              <p className="rounded-xl bg-ink-50 px-3.5 py-2.5 text-xs font-bold text-ink-600">
                {t('pi_pay_login_hint')}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-5 space-y-4">
        {visibleSellerOrders.map((sellerOrder) => (
          <div key={sellerOrder.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 bg-ink-50/60 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-ink-800">
                  {localizeStoreName(lang, sellerOrder.seller.sellerProfile?.storeName) || sellerOrder.seller.name}
                </span>
                <StatusBadge status={sellerOrder.status} t={t} />
              </div>
              <span className="text-[11px] font-semibold text-ink-400">
                {t('seller_part')} #{sellerOrder.id.slice(-6).toUpperCase()}
              </span>
            </div>
            <div className="divide-y divide-ink-100">
              {sellerOrder.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <div className="line-clamp-1 text-xs font-bold text-ink-800">{item.productTitle}</div>
                    <div className="text-[11px] text-ink-400">
                      {item.size} · {item.color} · {item.qty} × {money(item.unitPrice, lang)}
                      {item.priceType === 'wholesale' && (
                        <span className="ms-1 font-bold text-emerald-600">({t('wholesale')})</span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-bold text-ink-900">{money(item.lineTotal, lang)}</div>
                </div>
              ))}
            </div>
            <div className="grid gap-2 border-t border-ink-100 px-4 py-3 text-xs sm:grid-cols-3">
              <div>
                <div className="text-[11px] text-ink-400">{t('subtotal')}</div>
                <div className="font-bold text-ink-900">{money(sellerOrder.subtotal, lang)}</div>
              </div>
              {(isAdmin || isSellerInOrder) && (
                <>
                  <div>
                    <div className="text-[11px] text-ink-400">
                      {t('commission')} ({percent(sellerOrder.commissionRate)})
                    </div>
                    <div className="font-bold text-ink-900">{money(sellerOrder.commissionAmount, lang)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-ink-400">{t('seller_net')}</div>
                    <div className="font-bold text-emerald-700">{money(sellerOrder.sellerNet, lang)}</div>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <Link href={user.role === 'admin' ? '/admin/orders' : user.role === 'seller' ? '/seller/orders' : '/account/orders'} className="btn-ghost">
          {t('back_to_orders')}
        </Link>
      </div>
    </div>
  );
}
