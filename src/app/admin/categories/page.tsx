import { prisma } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { getI18n, pick } from '@/lib/i18n';
import { deleteCategory } from '@/app/actions/admin';
import CategoryForm from '@/components/CategoryForm';

export default async function AdminCategoriesPage() {
  // The layout also guards this page, but a layout and a page render in
  // parallel: without this line the page can stream its data before the
  // layout's redirect is applied.
  await requireRole('admin', '/admin');
  const { lang, t } = await getI18n();
  const categories = await prisma.category.findMany({
    orderBy: { nameAr: 'asc' },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h2 className="mb-3 text-sm font-extrabold text-ink-900">{t('add_category')}</h2>
        <CategoryForm labels={{ nameAr: t('category_name_ar'), nameEn: t('category_name_en'), cta: t('add_category') }} />
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-ink-50/60">
            <tr>
              <th className="th">{t('category')}</th>
              <th className="th">slug</th>
              <th className="th">{t('products_total')}</th>
              <th className="th">{t('action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {categories.map((category) => (
              <tr key={category.id}>
                <td className="td font-bold text-ink-900">{pick(lang, category.nameAr, category.nameEn)}</td>
                <td className="td text-xs text-ink-400">{category.slug}</td>
                <td className="td text-xs">{category._count.products}</td>
                <td className="td">
                  {category._count.products === 0 ? (
                    <form action={deleteCategory}>
                      <input type="hidden" name="id" value={category.id} />
                      <button type="submit" className="text-xs font-bold text-rose-600 hover:underline">
                        {t('delete')}
                      </button>
                    </form>
                  ) : (
                    <span className="text-[11px] text-ink-300">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
