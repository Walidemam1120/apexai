import Link from 'next/link';
import { getI18n } from '@/lib/i18n';

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-start px-4 py-16">
      <p className="text-sm font-black uppercase tracking-widest text-signal-600">404</p>
      <h1 className="mt-2 text-3xl font-black text-ink-950">{t('not_found_title')}</h1>
      <p className="mt-3 leading-relaxed text-ink-600">{t('not_found_body')}</p>
      <Link href="/" className="btn-primary mt-6">{t('back_to_store')}</Link>
    </section>
  );
}
