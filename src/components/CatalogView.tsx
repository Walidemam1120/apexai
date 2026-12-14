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

  const categories = await prisma.category.findMany({ orderBy: { nameAr: 'asc' } });

  const products = await prisma.product.findMany({
    where: {
      status: 'active',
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
      images: { orderBy: { position: 'asc' }, take: 1 },
      category: true,
      seller: { include: { sellerProfile: true } },
    },
    take: 60,
  });

  const cheapest = products.length
    ? products.reduce(
        (min, product) =>
          (mode === 'wholesale' ? product.wholesalePrice : product.retailPrice).lt(min)
            ? mode === 'wholesale'
              ? product.wholesalePrice
              : product.retailPrice
            : min,
        mode === 'wholesale' ? products[0].wholesalePrice : products[0].retailPrice,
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
      <section className="border-b border-ink-100 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-[1.15fr_0.85fr] md:py-14">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge bg-clay-50 text-clay-700">{t('youth_tagline')}</span>
              <span className="badge bg-ink-100 text-ink-600">
                {mode === 'wholesale' ? t('wholesale_store_title') : t('retail_store_title')}
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-black leading-[1.25] tracking-tight text-ink-900 md:text-[2.4rem]">
              {mode === 'wholesale' ? t('wholesale_store_title') : t('hero_title')}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-500">
              {mode === 'wholesale' ? t('wholesale_store_sub') : t('hero_sub')}
            </p>
            <form action={base} className="mt-6 flex max-w-lg gap-2">
              <input
                name="q"
                defaultValue={q}
                placeholder={t('search_placeholder')}
                className="input"
                aria-label={t('search')}
              />
              {cat && <input type="hidden" name="cat" value={cat} />}
              <button type="submit" className="btn-primary shrink-0">
                {t('search')}
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
              <Link
                href="/"
                className={`rounded-full border px-3.5 py-1.5 ${
                  mode === 'retail' ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-600'
                }`}
              >
                {t('section_retail')}
              </Link>
              <Link
                href="/wholesale"
                className={`rounded-full border px-3.5 py-1.5 ${
                  mode === 'wholesale' ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-600'
                }`}
              >
                {t('section_wholesale')}
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card p-4">
              <div className="text-[11px] font-bold text-ink-400">{t('nav_home')}</div>
              <div className="mt-1 text-2xl font-black text-ink-900">{products.length}</div>
              <div className="mt-1 text-[11px] text-ink-500">{t('products_count')}</div>
            </div>
            <div className="card p-4">
              <div className="text-[11px] font-bold text-ink-400">{t('starting_from')}</div>
              <div className="mt-1 text-2xl font-black text-clay-600">{cheapest ? money(cheapest, lang) : '—'}</div>
              <div className="mt-1 text-[11px] text-ink-500">{mode === 'wholesale' ? t('wholesale') : t('retail')}</div>
            </div>
            {mode === 'wholesale' ? (
              <Link href="/" className="card col-span-full p-4">
                <div className="text-[11px] font-bold text-clay-600">{t('retail_store_title')}</div>
                <div className="mt-1 text-sm font-bold text-ink-900">{t('browse_retail')} →</div>
                <div className="mt-1 text-[11px] text-ink-400">{t('retail_store_sub')}</div>
              </Link>
            ) : (
              <Link href="/wholesale" className="card col-span-full p-4">
                <div className="text-[11px] font-bold text-clay-600">{t('wholesale_store_title')}</div>
                <div className="mt-1 text-sm font-bold text-ink-900">{t('browse_wholesale')} →</div>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={withQuery({ cat: '' })}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              cat === '' ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-600 hover:border-ink-400'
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
                  ? 'border-ink-900 bg-ink-900 text-white'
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
                className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 ${sort === value ? 'bg-ink-900 text-white' : 'hover:bg-ink-100'}`}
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
