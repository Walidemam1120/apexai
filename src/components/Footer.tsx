import { getI18n } from '@/lib/i18n';

export default async function Footer() {
  const { t } = await getI18n();
  return (
    <footer className="mt-16 border-t border-ink-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base font-black text-ink-900">apexai</span>
          <span className="text-xs">{t('tagline')}</span>
        </div>
        <p className="text-xs">{t('footer_note')}</p>
      </div>
    </footer>
  );
}
