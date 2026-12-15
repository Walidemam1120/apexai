import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { updateSellerStatus } from '@/app/actions/admin';
import StatusBadge from '@/components/StatusBadge';

export default async function AdminSellersPage() {
  // The layout also guards this page, but a layout and a page render in
  // parallel: without this line the page can stream its data before the
  // layout's redirect is applied.
  await requireRole('admin', '/admin');
  const { t } = await getI18n();
  const sellers = await prisma.sellerProfile.findMany({
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    include: { user: { include: { _count: { select: { products: true } } } } },
  });

  return (
    <div className="card overflow-x-auto">
      <table className="w-full">
        <thead className="bg-ink-50/60">
          <tr>
            <th className="th">{t('store')}</th>
            <th className="th">{t('name')}</th>
            <th className="th">{t('email')}</th>
            <th className="th">{t('products_total')}</th>
            <th className="th">{t('status')}</th>
            <th className="th">{t('action')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {sellers.map((seller) => (
            <tr key={seller.id}>
              <td className="td font-bold text-ink-900">{seller.storeName}</td>
              <td className="td text-xs">{seller.user.name}</td>
              <td className="td text-xs text-ink-500">{seller.user.email}</td>
              <td className="td text-xs">{seller.user._count.products}</td>
              <td className="td">
                <StatusBadge status={seller.status} t={t} />
              </td>
              <td className="td">
                <div className="flex gap-2">
                  {seller.status !== 'approved' && (
                    <form action={updateSellerStatus}>
                      <input type="hidden" name="sellerProfileId" value={seller.id} />
                      <input type="hidden" name="status" value="approved" />
                      <button type="submit" className="btn-primary btn-sm">
                        {t('approve')}
                      </button>
                    </form>
                  )}
                  {seller.status !== 'rejected' && (
                    <form action={updateSellerStatus}>
                      <input type="hidden" name="sellerProfileId" value={seller.id} />
                      <input type="hidden" name="status" value="rejected" />
                      <button type="submit" className="btn-ghost btn-sm text-rose-600">
                        {t('reject')}
                      </button>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {sellers.length === 0 && (
            <tr>
              <td className="td text-center text-xs text-ink-400" colSpan={6}>
                —
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
