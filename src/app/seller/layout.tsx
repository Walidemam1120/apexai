import Link from 'next/link';
import { getI18n } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  const user = await requireUser('/seller');
  if (user.role === 'customer') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="card p-8 text-center text-sm text-ink-600">{t('no_permission')}</div>
      </div>
    );
  }

  const tabs = [
    { href: '/seller', label: t('seller_dashboard') },
    { href: '/seller/products', label: t('seller_products') },
    { href: '/seller/orders', label: t('seller_orders') },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-ink-900">{user.sellerProfile?.storeName ?? t('seller_dashboard')}</h1>
          <p className="text-xs text-ink-500">{user.email}</p>
        </div>
        <nav className="flex flex-wrap gap-1 rounded-xl border border-ink-200 bg-white p-1 text-xs font-bold">
          {tabs.map((tab) => (
            <Link key={tab.href} href={tab.href} className="rounded-lg px-3 py-2 text-ink-600 hover:bg-ink-50 hover:text-ink-900">
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>

      {user.sellerProfile?.status !== 'approved' && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">
          {user.sellerProfile?.status === 'rejected' ? t('rejected') : t('seller_pending_note')}
        </div>
      )}

      <div className="mt-6">{children}</div>
    </div>
  );
}
