import { getI18n } from '@/lib/i18n';
import { isCheckoutHeld } from '@/lib/pi-mode';

/**
 * The one line that tells a visitor the prices are demo numbers. It sits under
 * the header so it is the first thing read on a phone, and it never covers the
 * storefront. When checkout is held it says so; when it is open it says the
 * payment works, so the banner is never wrong about the state of the store.
 */
export default async function DemoPriceBanner() {
  const { t } = await getI18n();
  const held = isCheckoutHeld();
  return (
    <div className="border-b border-signal-700 bg-signal-500 text-white">
      <div className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 text-[11px] font-bold leading-relaxed sm:text-xs">
        <span className="mt-0.5 shrink-0 rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
          {t('demo_prices_title')}
        </span>
        <p className="min-w-0">{held ? t('demo_prices_banner') : t('demo_prices_banner_live')}</p>
      </div>
    </div>
  );
}
