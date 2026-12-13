import { getI18n } from '@/lib/i18n';
import { getCommissionRate } from '@/lib/settings';
import SettingsForm from '@/components/SettingsForm';

export default async function AdminSettingsPage() {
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
