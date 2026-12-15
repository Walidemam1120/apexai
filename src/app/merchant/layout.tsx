import Link from 'next/link';
import { getI18n } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { merchantStoreFor } from '@/lib/merchant';

export default async function MerchantLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  const user = await requireUser('/merchant');
  const store = await merchantStoreFor(user.id);

  const tabs = store
    ? [
        { href: '/merchant', label: t('merchant_dashboard') },
        { href: '/merchants', label: t('section_merchants') },
      ]
    : [{ href: '/merchant/register', label: t('merchant_register_cta') }];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-ink-900">{store?.storeName ?? t('merchant_dashboard')}</h1>
          <p className="text-xs text-ink-500">
            {store?.governorate ? `${store.governorate} · ` : ''}
            {user.name}
          </p>
        </div>
        <nav className="flex flex-wrap gap-1 rounded-xl border border-ink-200 bg-white p-1 text-xs font-bold">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded-lg px-3 py-2 text-ink-600 hover:bg-ink-50 hover:text-ink-900"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}
