import { getI18n } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { getCommissionRate } from '@/lib/settings';
import SettingsForm from '@/components/SettingsForm';

export default async function AdminSettingsPage() {
  // The layout also guards this page, but a layout and a page render in
  // parallel: without this line the page can stream its data before the
  // layout's redirect is applied.
  await requireRole('admin', '/admin');
  const { t } = await getI18n();
  const rate = await getCommissionRate();

  return (
    <div className="card max-w-xl p-5">
      <h2 className="text-sm font-extrabold text-ink-900">{t('admin_settings')}</h2>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-400">{t('delivery_note')}</p>
      <div className="mt-4">
        <SettingsForm
          currentRate={rate.toString()}
          labels={{ label: t('commission_rate'), cta: t('save_settings') }}
        />
      </div>
    </div>
  );
}
