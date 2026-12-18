import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import { money } from '@/lib/money';
import { localizeStoreName } from '@/lib/seed-content';
import { readCart } from '@/lib/cart';
import { priceCart } from '@/lib/pricing';
import { updateLine, removeLine } from '@/app/actions/cart';
import { isCheckoutHeld } from '@/lib/pi-mode';

export default async function CartPage() {
  const { lang, t } = await getI18n();
  const lines = await readCart();
  const products = lines.length
    ? await prisma.product.findMany({
        where: { id: { in: [...new Set(lines.map((line) => line.productId))] } },
        include: { images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } }, seller: { include: { sellerProfile: true } } },
      })
    : [];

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
  const groupById = new Map(priced.groups.map((group) => [group.productId, group]));

  if (priced.lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="card p-10 text-center">
          <h1 className="text-xl font-black text-ink-900">{t('cart_title')}</h1>
          <p className="mt-2 text-sm text-ink-500">{t('cart_empty')}</p>
          <Link href="/" className="btn-primary mt-6">
            {t('cart_continue')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="section-title">{t('cart_title')}</h1>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          {priced.lines.map((line) => {
            const product = productById.get(line.productId);
            if (!product) return null;
            const group = groupById.get(line.productId);
            return (
              <div key={`${line.productId}-${line.size}-${line.color}`} className="card flex gap-3 p-3">
                <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-ink-100">
                  {product.images[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/product/${product.id}`} className="line-clamp-1 text-sm font-bold text-ink-900">
                        {pick(lang, product.titleAr, product.titleEn)}
                      </Link>
                      <p className="mt-0.5 text-[11px] font-semibold text-ink-400">
                        {t('size')}: {line.size} · {t('color')}: {line.color}
                      </p>
                      <p className="text-[11px] text-ink-400">{localizeStoreName(lang, product.seller.sellerProfile?.storeName)}</p>
                    </div>
                    <div className="text-end">
                      <div className="text-sm font-extrabold text-ink-900">{money(line.lineTotal, lang)}</div>
                      <div className="text-[11px] text-ink-400">
                        {money(line.unitPrice, lang)} × {line.qty}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <form action={updateLine} className="flex items-center gap-1.5">
                        <input type="hidden" name="productId" value={line.productId} />
                        <input type="hidden" name="size" value={line.size} />
                        <input type="hidden" name="color" value={line.color} />
                        <input
                          name="qty"
                          type="number"
                          min={1}
                          max={product.stock}
                          defaultValue={line.qty}
                          className="w-16 rounded-lg border border-ink-200 px-2 py-1.5 text-center text-sm"
                          aria-label={t('qty')}
                        />
                        <button type="submit" className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-ink-500 hover:bg-ink-50">
                          {t('update')}
                        </button>
                      </form>
                      <form action={removeLine}>
                        <input type="hidden" name="productId" value={line.productId} />
                        <input type="hidden" name="size" value={line.size} />
                        <input type="hidden" name="color" value={line.color} />
                        <button type="submit" className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-50">
                          {t('remove')}
                        </button>
                      </form>
                    </div>
                    {line.priceType === 'wholesale' && (
                      <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                        {t('wholesale_applied')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="h-fit space-y-3">
          <div className="card p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-ink-500">{t('subtotal')}</span>
              <span className="text-xl font-black text-ink-900">{money(priced.total, lang)}</span>
            </div>
            {isCheckoutHeld() ? (
              <div className="mt-4 rounded-xl border border-signal-200 bg-signal-50 px-3.5 py-3 text-[11px] font-bold leading-relaxed text-signal-700">
                {t('checkout_held')}
              </div>
            ) : (
              <Link href="/checkout" className="btn-accent mt-4 w-full">
                {t('checkout')}
              </Link>
            )}
            <Link href="/" className="mt-2 block text-center text-xs font-bold text-ink-500 hover:text-ink-900">
              {t('cart_continue')}
            </Link>
          </div>
          <p className="px-1 text-[11px] leading-relaxed text-ink-400">{t('pricing_note')}</p>
        </aside>
      </div>
    </div>
  );
}
