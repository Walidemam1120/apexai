import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import ProductCard, { type StoreMode } from './ProductCard';
import { money } from '@/lib/money';

type SearchParams = { q?: string; cat?: string; sort?: string };

export default async function CatalogView({
  mode,
  searchParams,
}: {
  mode: StoreMode;
  searchParams: SearchParams;
}) {
  const { lang, t } = await getI18n();
  const q = (searchParams.q ?? '').trim();
  const cat = searchParams.cat ?? '';
  const sort = searchParams.sort ?? 'newest';
  const base = mode === 'wholesale' ? '/wholesale' : '/';

  // Only categories that actually hold something to sell: an empty shelf in the
  // filter row reads as a broken shop.
  const categories = await prisma.category.findMany({
    where: { products: { some: { status: 'active', NOT: { seller: { sellerProfile: { is: { marketplace: true } } } } } } },
    orderBy: { nameAr: 'asc' },
  });

  const products = await prisma.product.findMany({
    where: {
      status: 'active',
      // Merchant products live in their own section (/merchants), not on the
      // store's own shelves.
      NOT: { seller: { sellerProfile: { is: { marketplace: true } } } },
      ...(cat ? { category: { slug: cat } } : {}),
      ...(q
        ? {
            OR: [
              { titleAr: { contains: q, mode: 'insensitive' as const } },
              { titleEn: { contains: q, mode: 'insensitive' as const } },
              { description: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    },
    orderBy:
      sort === 'price_asc'
        ? { [mode === 'wholesale' ? 'wholesalePrice' : 'retailPrice']: 'asc' }
        : sort === 'price_desc'
          ? { [mode === 'wholesale' ? 'wholesalePrice' : 'retailPrice']: 'desc' }
          : { createdAt: 'desc' },
    include: {
      images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } },
      category: true,
      seller: { include: { sellerProfile: true } },
    },
    take: 60,
  });

  // Products the owner has not priced yet are stored at 0 and are left out of
  // the "starting from" figure instead of making it look free.
  const priced = products.filter(
    (product) => Number(mode === 'wholesale' ? product.wholesalePrice : product.retailPrice) > 0,
  );
  const cheapest = priced.length
    ? priced.reduce(
        (min, product) =>
          (mode === 'wholesale' ? product.wholesalePrice : product.retailPrice).lt(min)
            ? mode === 'wholesale'
              ? product.wholesalePrice
              : product.retailPrice
            : min,
        mode === 'wholesale' ? priced[0].wholesalePrice : priced[0].retailPrice,
      )
    : null;

  const withQuery = (extra: Record<string, string>) => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (cat) next.set('cat', cat);
    if (sort !== 'newest') next.set('sort', sort);
    for (const [key, value] of Object.entries(extra)) next.set(key, value);
    const query = next.toString();
    return `${base}${query ? `?${query}` : ''}`;
  };

  const activeCategory = categories.find((category) => category.slug === cat);

  return (
    <div>
      <section className="border-b border-ink-950 bg-ink-950 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-[1.15fr_0.85fr] md:py-14">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge bg-signal-500 text-white">{t('youth_tagline')}</span>
              <span className="badge border border-white/25 text-white/80">
                {mode === 'wholesale' ? t('wholesale_store_title') : t('retail_store_title')}
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-black leading-[1.25] tracking-tight text-white md:text-[2.4rem]">
              {mode === 'wholesale' ? t('wholesale_store_title') : t('hero_title')}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-300">
              {mode === 'wholesale' ? t('wholesale_store_sub') : t('hero_sub')}
            </p>
            <form action={base} className="mt-6 flex max-w-lg gap-2">
              <input
                name="q"
                defaultValue={q}
                placeholder={t('search_placeholder')}
                className="input border-white/15 bg-white/5 text-white placeholder:text-white/40 focus:border-white/70"
                aria-label={t('search')}
              />
              {cat && <input type="hidden" name="cat" value={cat} />}
              <button type="submit" className="btn shrink-0 bg-white text-ink-950 hover:bg-ink-100">
                {t('search')}
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
              <Link
                href="/"
                className={`rounded-full border px-3.5 py-1.5 ${
                  mode === 'retail' ? 'border-white bg-white text-ink-950' : 'border-white/25 text-white/80 hover:border-white/60'
                }`}
              >
                {t('section_retail')}
              </Link>
              <Link
                href="/wholesale"
                className={`rounded-full border px-3.5 py-1.5 ${
                  mode === 'wholesale' ? 'border-white bg-white text-ink-950' : 'border-white/25 text-white/80 hover:border-white/60'
                }`}
              >
                {t('section_wholesale')}
              </Link>
              <Link
                href="/merchants"
                className="rounded-full border border-white/25 px-3.5 py-1.5 text-white/80 hover:border-white/60"
              >
                {t('section_merchants')}
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-white/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/uploads/catalogue/tracksuit-pair-front.jpg"
                alt=""
                className="aspect-[16/11] w-full object-cover object-[50%_28%] md:aspect-[4/5] md:object-center"
                decoding="async"
                fetchPriority="high"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950 via-ink-950/80 to-transparent p-4 pt-24">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-signal-300">{t('newest')}</div>
                    <div className="mt-1 text-xl font-black text-white">
                      {products.length}{' '}
                      <span className="text-xs font-bold text-ink-300">{t('products_count')}</span>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="text-[10px] font-bold text-ink-300">{t('starting_from')}</div>
                    <div className={`text-base font-black ${cheapest ? 'text-white' : 'text-signal-200'}`}>
                      {cheapest ? money(cheapest, lang) : t('prices_coming')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {mode === 'wholesale' ? (
              <Link
                href="/"
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 hover:border-white/40"
              >
                <div>
                  <div className="text-[11px] font-bold text-signal-300">{t('retail_store_title')}</div>
                  <div className="mt-0.5 text-sm font-bold text-white">{t('browse_retail')} ←</div>
                </div>
                <span aria-hidden="true" className="text-lg text-white/40">↔</span>
              </Link>
            ) : (
              <Link
                href="/wholesale"
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 hover:border-white/40"
              >
                <div>
                  <div className="text-[11px] font-bold text-signal-300">{t('wholesale_store_title')}</div>
                  <div className="mt-0.5 text-sm font-bold text-white">{t('browse_wholesale')} ←</div>
                </div>
                <span aria-hidden="true" className="text-lg text-white/40">↔</span>
              </Link>
            )}
            <Link
              href="/merchants"
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 hover:border-white/40"
            >
              <div>
                <div className="text-[11px] font-bold text-signal-300">{t('section_merchants')}</div>
                <div className="mt-0.5 text-sm font-bold text-white">{t('merchants_sub')}</div>
              </div>
              <span aria-hidden="true" className="shrink-0 text-lg text-white/40">←</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={withQuery({ cat: '' })}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              cat === '' ? 'border-ink-950 bg-ink-950 text-white' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-400'
            }`}
          >
            {t('all_categories')}
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={withQuery({ cat: category.slug })}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                cat === category.slug
                  ? 'border-ink-950 bg-ink-950 text-white'
                  : 'border-ink-200 bg-white text-ink-600 hover:border-ink-400'
              }`}
            >
              {pick(lang, category.nameAr, category.nameEn)}
            </Link>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">
            {q
              ? `${t('search')}: ${q}`
              : activeCategory
                ? pick(lang, activeCategory.nameAr, activeCategory.nameEn)
                : mode === 'wholesale'
                  ? t('wholesale_store_title')
                  : t('retail_store_title')}
            <span className="ms-2 text-xs font-bold text-ink-400">
              {products.length} {t('products_count')}
            </span>
          </h2>
          {/* One line at phone width: the English labels are long enough to wrap
              mid-phrase, so the row scrolls instead of breaking. */}
          <div className="flex min-w-0 max-w-full items-center gap-1 overflow-x-auto text-xs font-bold text-ink-500 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="me-1 shrink-0 whitespace-nowrap text-ink-400">{t('sort')}:</span>
            {[
              ['newest', t('sort_newest')],
              ['price_asc', t('sort_price_asc')],
              ['price_desc', t('sort_price_desc')],
            ].map(([value, label]) => (
              <Link
                key={value}
                href={withQuery({ sort: value })}
                className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 ${sort === value ? 'bg-ink-950 text-white' : 'hover:bg-ink-100'}`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        {products.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-100 text-xl text-ink-400">⌕</span>
            <p className="text-sm font-bold text-ink-800">{t('no_products')}</p>
            <p className="text-xs text-ink-500">{t('no_products_hint')}</p>
            {q || cat || sort !== 'newest' ? (
              <Link href={base} className="btn-ghost btn-sm mt-3">
                {t('clear_filters')}
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} lang={lang} t={t} mode={mode} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
