import Link from 'next/link';
import { getI18n } from '@/lib/i18n';
import { getCurrentUser, homeForRole } from '@/lib/auth';
import { cartCount } from '@/lib/cart';
import { setLang } from '@/app/actions/lang';
import { logout } from '@/app/actions/auth';

export default async function Header() {
  const { lang, t } = await getI18n();
  const [user, count] = await Promise.all([getCurrentUser(), cartCount()]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex shrink-0 items-baseline gap-1.5">
          <span className="text-xl font-black tracking-tight text-ink-900">apexai</span>
          <span className="h-1.5 w-1.5 rounded-full bg-clay-500" />
        </Link>

        <nav className="hidden min-w-0 items-center gap-1 overflow-hidden text-sm font-semibold text-ink-600 md:flex">
          <Link className="rounded-lg px-3 py-2 hover:bg-ink-50 hover:text-ink-900" href="/">
            {t('section_retail')}
          </Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-ink-50 hover:text-ink-900" href="/wholesale">
            {t('section_wholesale')}
          </Link>
          {user && user.role === 'customer' && (
            <Link className="rounded-lg px-3 py-2 hover:bg-ink-50 hover:text-ink-900" href="/account/orders">
              {t('nav_orders')}
            </Link>
          )}
          {user && (user.role === 'seller' || user.role === 'admin') && (
            <Link className="rounded-lg px-3 py-2 hover:bg-ink-50 hover:text-ink-900" href="/seller">
              {t('nav_seller')}
            </Link>
          )}
          {user && user.role === 'admin' && (
            <Link className="rounded-lg px-3 py-2 hover:bg-ink-50 hover:text-ink-900" href="/admin">
              {t('nav_admin')}
            </Link>
          )}
        </nav>

        <div className="ms-auto flex min-w-0 shrink-0 items-center gap-2">
          <form action={setLang}>
            <input type="hidden" name="lang" value={lang === 'ar' ? 'en' : 'ar'} />
            <button type="submit" className="rounded-lg px-2.5 py-2 text-xs font-bold text-ink-500 hover:bg-ink-50 hover:text-ink-900">
              {t('lang_switch')}
            </button>
          </form>

          <Link
            href="/cart"
            className="relative rounded-lg border border-ink-200 px-3 py-2 text-sm font-semibold text-ink-800 hover:border-ink-400"
          >
            {t('nav_cart')}
            {count > 0 && (
              <span className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-clay-500 px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={homeForRole(user.role)}
                className="hidden rounded-lg bg-ink-50 px-3 py-2 text-xs font-bold text-ink-700 sm:block"
              >
                {user.name}
              </Link>
              <form action={logout}>
                <button type="submit" className="rounded-lg px-2.5 py-2 text-xs font-semibold text-ink-500 hover:text-ink-900">
                  {t('nav_logout')}
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-700 hover:text-ink-900">
                {t('nav_login')}
              </Link>
              <Link href="/register" className="btn-primary btn-sm">
                {t('nav_register')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
