import Link from 'next/link';
import { prisma } from '@/lib/db';
import { getI18n, pick } from '@/lib/i18n';
import { money } from '@/lib/money';
import { requireUser } from '@/lib/auth';
import { deleteProduct } from '@/app/actions/seller';
import StatusBadge from '@/components/StatusBadge';

export default async function SellerProductsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const { lang, t } = await getI18n();
  const user = await requireUser('/seller/products');

  const products = await prisma.product.findMany({
    where: { sellerId: user.id },
    orderBy: { createdAt: 'desc' },
    include: { images: { orderBy: { position: 'asc' }, take: 1, select: { url: true } }, category: true, variants: true },
  });

  const approved = user.sellerProfile?.status === 'approved';

  return (
    <div className="space-y-4">
      {saved && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
          ✓ {t('product_saved')}
        </div>
      )}
      <div className="flex items-center justify-between">
        <h2 className="section-title">{t('seller_products')}</h2>
        {approved && (
          <Link href="/seller/products/new" className="btn-primary btn-sm">
            + {t('new_product')}
          </Link>
        )}
      </div>

      {products.length === 0 ? (
        <div className="card p-10 text-center text-sm text-ink-400">{t('no_products_yet')}</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full">
            <thead className="bg-ink-50/60">
              <tr>
                <th className="th">{t('title_ar')}</th>
                <th className="th">{t('category')}</th>
                <th className="th">{t('retail_price')}</th>
                <th className="th">{t('wholesale_price')}</th>
                <th className="th">{t('stock_qty')}</th>
                <th className="th">{t('status')}</th>
                <th className="th"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-8 shrink-0 overflow-hidden rounded-md bg-ink-100">
                        {product.images[0] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div>
                        <div className="max-w-52 truncate font-bold text-ink-900">
                          {pick(lang, product.titleAr, product.titleEn)}
                        </div>
                        <div className="text-[11px] text-ink-400">
                          {[...new Set(product.variants.map((variant) => variant.size))].join(' · ')}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="td text-xs">{pick(lang, product.category.nameAr, product.category.nameEn)}</td>
                  <td className="td">{money(product.retailPrice, lang)}</td>
                  <td className="td">
                    {money(product.wholesalePrice, lang)}
                    <div className="text-[11px] text-ink-400">
                      {t('wholesale_from')} {product.wholesaleMinQty}
                    </div>
                  </td>
                  <td className="td">{product.stock}</td>
                  <td className="td">
                    <StatusBadge status={product.status} t={t} />
                  </td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <Link href={`/seller/products/${product.id}`} className="text-xs font-bold text-signal-600 hover:underline">
                        {t('edit_product')}
                      </Link>
                      <form action={deleteProduct}>
                        <input type="hidden" name="id" value={product.id} />
                        <button type="submit" className="text-xs font-bold text-rose-600 hover:underline">
                          {t('delete')}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
