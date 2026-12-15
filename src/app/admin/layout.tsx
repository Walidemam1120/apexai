import Link from 'next/link';
import { getI18n } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  await requireRole('admin', '/admin');

  const tabs = [
    { href: '/admin', label: t('admin_dashboard') },
    { href: '/admin/sellers', label: t('admin_sellers') },
    { href: '/admin/merchants', label: t('admin_merchants') },
    { href: '/admin/categories', label: t('admin_categories') },
    { href: '/admin/orders', label: t('admin_orders') },
    { href: '/admin/engagement', label: t('admin_engagement') },
    { href: '/admin/settings', label: t('admin_settings') },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-black text-ink-900">{t('admin_dashboard')}</h1>
        <nav className="flex flex-wrap gap-1 rounded-xl border border-ink-200 bg-white p-1 text-xs font-bold">
          {tabs.map((tab) => (
            <Link key={tab.href} href={tab.href} className="rounded-lg px-3 py-2 text-ink-600 hover:bg-ink-50 hover:text-ink-900">
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}
