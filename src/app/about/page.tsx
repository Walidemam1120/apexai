import Link from 'next/link';
import { getI18n } from '@/lib/i18n';

export default async function AboutPage() {
  const { t } = await getI18n();
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-black text-ink-950">{t('about_title')}</h1>
      <p className="mt-4 leading-relaxed text-ink-700">{t('about_body')}</p>
      <ul className="mt-6 space-y-3 leading-relaxed text-ink-700">
        <li>{t('about_retail')}</li>
        <li>{t('about_wholesale')}</li>
        <li>{t('about_merchants')}</li>
      </ul>
      <p className="mt-6 leading-relaxed text-ink-700">{t('about_contact')}</p>
      <div className="mt-8 flex flex-wrap gap-3 text-sm font-bold">
        <Link href="/privacy" className="text-signal-700 hover:underline">{t('nav_privacy')}</Link>
        <Link href="/terms" className="text-signal-700 hover:underline">{t('nav_terms')}</Link>
        <Link href="/" className="text-signal-700 hover:underline">{t('back_to_store')}</Link>
      </div>
    </section>
  );
}
