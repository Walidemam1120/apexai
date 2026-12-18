import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { isPricePending, money } from '@/lib/money';
import { pick, type Lang, type Dict } from '@/lib/i18n';
import { localizeStoreName } from '@/lib/seed-content';
import { isCheckoutHeld } from '@/lib/pi-mode';

type CardProduct = {
  id: string;
  titleAr: string;
  titleEn: string;
  retailPrice: Prisma.Decimal;
  wholesalePrice: Prisma.Decimal;
  wholesaleMinQty: number;
  stock: number;
  images: { url: string }[];
  category: { nameAr: string; nameEn: string };
  seller: { sellerProfile: { storeName: string } | null };
};

export type StoreMode = 'retail' | 'wholesale';

export default function ProductCard({
  product,
  lang,
  t,
  mode = 'retail',
}: {
  product: CardProduct;
  lang: Lang;
  t: (key: keyof Dict) => string;
  mode?: StoreMode;
}) {
  const image = product.images[0]?.url;
  const href = `${mode === 'wholesale' ? '/wholesale' : ''}/product/${product.id}`;
  const primaryPrice = mode === 'wholesale' ? product.wholesalePrice : product.retailPrice;
  const pending = isPricePending(primaryPrice);

  return (
    <Link href={href} className="group card overflow-hidden transition-colors hover:border-ink-400">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-marl-200">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={pick(lang, product.titleAr, product.titleEn)}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-marl-200 to-marl-300 text-2xl font-black text-ink-300">
            apexai
          </div>
        )}
        {/* The red piping, as a hairline that shows on hover. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-signal-500 opacity-0 transition-opacity group-hover:opacity-100"
        />
        <span className="absolute end-2 top-2 rounded-full bg-ink-950/90 px-2.5 py-1 text-[11px] font-bold text-white">
          {pick(lang, product.category.nameAr, product.category.nameEn)}
        </span>
        {product.stock === 0 && (
          <span className="absolute inset-x-0 bottom-0 bg-ink-950/85 py-1.5 text-center text-[11px] font-bold text-white">
            {t('out_of_stock')}
          </span>
        )}
      </div>
      <div className="space-y-2 p-3.5">
        <h3 className="line-clamp-2 min-h-[2.6rem] text-sm font-bold leading-snug text-ink-900">
          {pick(lang, product.titleAr, product.titleEn)}
        </h3>
        <div className="flex items-baseline justify-between gap-2">
          {pending ? (
            <span className="badge bg-signal-50 text-signal-700">{t('price_pending')}</span>
          ) : (
            <span className="text-base font-extrabold text-ink-900">{money(primaryPrice, lang)}</span>
          )}
          {mode === 'wholesale' && !pending && (
            <span className="rounded-full bg-signal-50 px-2 py-0.5 text-[11px] font-bold text-signal-700">
              {t('wholesale')}{isCheckoutHeld() ? ` · ${t('demo_prices_title')}` : ''}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-ink-100 pt-2 text-[11px] text-ink-400">
          {mode === 'wholesale' ? (
            <span className="font-semibold">
              {t('min_order_qty')} {product.wholesaleMinQty} {t('pieces')}
            </span>
          ) : (
            <span className="truncate">{localizeStoreName(lang, product.seller.sellerProfile?.storeName)}</span>
          )}
          {mode === 'wholesale' && (
            <span className="truncate">{localizeStoreName(lang, product.seller.sellerProfile?.storeName)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
