import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import { money } from '@/lib/money';
import { readCart } from '@/lib/cart';
import { priceCart } from '@/lib/pricing';
import { requireUser } from '@/lib/auth';
import { isCheckoutHeld, isPiOnly } from '@/lib/pi-mode';
import { localizeStoreName } from '@/lib/seed-content';
import CheckoutForm from '@/components/CheckoutForm';

export default async function CheckoutPage() {
  const { lang, t } = await getI18n();
  const piOnly = isPiOnly();
  const held = isCheckoutHeld();
  const user = await requireUser('/checkout');
  if (user.role === 'admin') redirect('/admin');

  const lines = await readCart();
  if (lines.length === 0) redirect('/cart');

  const products = await prisma.product.findMany({
    where: { id: { in: [...new Set(lines.map((line) => line.productId))] } },
    include: { images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } }, seller: { include: { sellerProfile: true } } },
  });
  const priced = priceCart(
    products.map((product) => ({
      id: product.id,
      titleAr: product.titleAr,
      titleEn: product.titleEn,
      retailPrice: product.retailPrice,
      wholesalePrice: product.wholesalePrice,
      wholesaleMinQty: product.wholesaleMinQty,
      stock: product.stock,
    })),
    lines,
  );
  const productById = new Map(products.map((product) => [product.id, product]));
  const sellers = [
    ...new Set(
      priced.lines.map((line) =>
        localizeStoreName(lang, productById.get(line.productId)?.seller.sellerProfile?.storeName),
      ),
    ),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="section-title">{t('checkout_title')}</h1>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="card p-5">
          {held ? (
            <div className="space-y-2">
              <p className="text-sm font-extrabold text-signal-700">{t('checkout_held')}</p>
              <p className="text-xs leading-relaxed text-ink-500">{t('checkout_held_hint')}</p>
              <Link href="/" className="btn-ghost btn-sm mt-2 inline-flex">
                {t('cart_continue')}
              </Link>
            </div>
          ) : (
          <CheckoutForm
            piOnly={piOnly}
            piPayLabel={t('pi_payment')}
            defaultAddress=""
            defaultPhone={user.phone ?? ''}
            labels={{
              address: t('address'),
              phone: t('phone'),
              payment: t('payment_method'),
              cod: t('cod'),
              cta: t('place_order'),
              note: piOnly ? t('pi_only_pay_note') : t('delivery_note'),
            }}
          />
          )}
        </div>

        <aside className="card h-fit p-5">
          <h2 className="text-sm font-extrabold text-ink-900">{t('order_summary')}</h2>
          <div className="mt-3 divide-y divide-ink-100">
            {priced.lines.map((line) => {
              const product = productById.get(line.productId);
              if (!product) return null;
              return (
                <div key={`${line.productId}-${line.size}-${line.color}`} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="line-clamp-1 text-xs font-bold text-ink-800">
                      {pick(lang, product.titleAr, product.titleEn)}
                    </div>
                    <div className="text-[11px] text-ink-400">
                      {line.size} · {line.color} · {line.qty} {t('pieces')}
                      {line.priceType === 'wholesale' && (
                        <span className="ms-1 font-bold text-emerald-600">({t('wholesale')})</span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-bold text-ink-900">{money(line.lineTotal, lang)}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-3">
            <span className="text-sm font-semibold text-ink-500">{t('total')}</span>
            <span className="text-xl font-black text-ink-900">{money(priced.total, lang)}</span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
            {piOnly ? t('pi_only_pay_note') : t('delivery_note')} {sellers.filter(Boolean).join(' · ')}
          </p>
          <Link href="/cart" className="mt-3 block text-center text-xs font-bold text-ink-500 hover:text-ink-900">
            {t('nav_cart')}
          </Link>
        </aside>
      </div>
    </div>
  );
}
