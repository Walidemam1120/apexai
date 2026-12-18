import Link from 'next/link';
import { getI18n } from '@/lib/i18n';
import { isPiOnly } from '@/lib/pi-mode';

export default async function Footer() {
  const { t } = await getI18n();
  const piOnly = isPiOnly();
  return (
    <footer className="mt-16 border-t border-ink-900 bg-ink-950 text-ink-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-300 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base font-black text-white">apexai</span>
          <span className="text-xs">{t('tagline')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <Link href="/about" className="font-bold text-ink-300 hover:text-white">
            {t('nav_about')}
          </Link>
          <Link href="/privacy" className="font-bold text-ink-300 hover:text-white">
            {t('nav_privacy')}
          </Link>
          <Link href="/terms" className="font-bold text-ink-300 hover:text-white">
            {t('nav_terms')}
          </Link>
          <p>{piOnly ? t('footer_note_pi') : t('footer_note')}</p>
        </div>
      </div>
    </footer>
  );
}
