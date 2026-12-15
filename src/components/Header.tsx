import Link from 'next/link';
import { getI18n } from '@/lib/i18n';
import { getCurrentUser, homeForRole } from '@/lib/auth';
import { cartCount } from '@/lib/cart';
import { setLang } from '@/app/actions/lang';
import { logout } from '@/app/actions/auth';
import { isPiOnly } from '@/lib/pi-mode';

export default async function Header() {
  const { lang, t } = await getI18n();
  const [user, count] = await Promise.all([getCurrentUser(), cartCount()]);
  // Pi-only builds have one way in: Pi sign-in. No separate sign-up path.
  const piOnly = isPiOnly();

  const sections: { href: string; label: string }[] = [
    { href: '/', label: t('section_retail') },
    { href: '/wholesale', label: t('section_wholesale') },
    { href: '/merchants', label: t('section_merchants') },
  ];
  // A marketplace merchant keeps one door into their own panel.
  const merchant = Boolean(user?.sellerProfile?.marketplace);
  if (merchant) sections.push({ href: '/merchant', label: t('merchant_dashboard') });
  if (user && user.role === 'customer' && !merchant) sections.push({ href: '/account/orders', label: t('nav_orders') });
  if (user && (user.role === 'seller' || user.role === 'admin') && !merchant) sections.push({ href: '/seller', label: t('nav_seller') });
  if (user && user.role === 'admin') sections.push({ href: '/admin', label: t('nav_admin') });

  // One shared chip style so every mobile nav target keeps a 44px tap height.
  const chip =
    'inline-flex min-h-11 shrink-0 items-center rounded-lg px-2.5 text-xs font-bold text-ink-300 hover:bg-white/10 hover:text-white';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/95 text-white backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 md:h-16 md:gap-4">
        <Link href="/" className="flex shrink-0 items-baseline gap-1.5 rounded-lg">
          <span className="text-xl font-black tracking-tight text-white">apexai</span>
          <span className="h-1.5 w-1.5 rounded-full bg-signal-500" />
        </Link>

        <nav className="hidden min-w-0 items-center gap-1 overflow-hidden text-sm font-semibold text-ink-200 md:flex">
          {sections.map((section) => (
            <Link key={section.href} className="rounded-lg px-3 py-2 hover:bg-white/10 hover:text-white" href={section.href}>
              {section.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex min-w-0 items-center gap-1.5 md:gap-2">
          <form action={setLang}>
            <input type="hidden" name="lang" value={lang === 'ar' ? 'en' : 'ar'} />
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-lg px-2.5 text-xs font-bold text-ink-300 hover:bg-white/10 hover:text-white"
            >
              {t('lang_switch')}
            </button>
          </form>

          <Link
            href="/cart"
            className="relative inline-flex min-h-10 items-center rounded-lg border border-white/25 px-2.5 text-xs font-semibold text-white hover:border-white/60 md:px-3 md:text-sm"
          >
            {t('nav_cart')}
            {count > 0 && (
              <span className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-signal-500 px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <Link
                  href={merchant ? '/merchant' : homeForRole(user.role)}
                  className="max-w-[10rem] truncate rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-white"
                >
                  {user.name}
                </Link>
                <form action={logout}>
                  <button type="submit" className="rounded-lg px-2.5 py-2 text-xs font-semibold text-ink-300 hover:text-white">
                    {t('nav_logout')}
                  </button>
                </form>
              </>
            ) : piOnly ? (
              <Link href="/login" className="btn-sm inline-flex items-center justify-center rounded-lg bg-white font-bold text-ink-950 hover:bg-ink-100">
                {t('nav_login')}
              </Link>
            ) : (
              <>
                <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-200 hover:text-white">
                  {t('nav_login')}
                </Link>
                <Link href="/register" className="btn-sm inline-flex items-center justify-center rounded-lg bg-white font-bold text-ink-950 hover:bg-ink-100">
                  {t('nav_register')}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Phones: a scrollable strip instead of a cramped row, so the sections
          stay reachable at 390px in both Arabic and English. */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-white/10 px-3 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
        {sections.map((section) => (
          <Link key={section.href} href={section.href} className={chip}>
            {section.label}
          </Link>
        ))}
        <span className="ms-auto" aria-hidden="true" />
        {user ? (
          <>
            <Link href={merchant ? '/merchant' : homeForRole(user.role)} className={`${chip} max-w-[8rem] truncate text-white`}>
              {user.name}
            </Link>
            <form action={logout}>
              <button type="submit" className={chip}>
                {t('nav_logout')}
              </button>
            </form>
          </>
        ) : piOnly ? (
          <Link
            href="/login"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-white px-3.5 text-xs font-bold text-ink-950"
          >
            {t('nav_login')}
          </Link>
        ) : (
          <>
            <Link href="/login" className={chip}>
              {t('nav_login')}
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-white px-3 text-xs font-bold text-ink-950"
            >
              {t('nav_register_short')}
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
