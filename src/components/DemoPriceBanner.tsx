import { getI18n } from '@/lib/i18n';

/**
 * The one line that tells a visitor the prices are demo numbers, shown on every
 * page while CHECKOUT_HOLD is on. It sits under the header so it is the first
 * thing read on a phone, and it never covers the storefront.
 */
export default async function DemoPriceBanner() {
  const { t } = await getI18n();
  return (
    <div className="border-b border-signal-700 bg-signal-500 text-white">
      <div className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 text-[11px] font-bold leading-relaxed sm:text-xs">
        <span className="mt-0.5 shrink-0 rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
          {t('demo_prices_title')}
        </span>
        <p className="min-w-0">{t('demo_prices_banner')}</p>
      </div>
    </div>
  );
}
