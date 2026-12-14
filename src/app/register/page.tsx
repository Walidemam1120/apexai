import { getI18n } from '@/lib/i18n';
import RegisterForm from '@/components/RegisterForm';
import PiSignInButton from '@/components/PiSignInButton';
import { piConfig } from '@/lib/pi';
import { isPiOnly } from '@/lib/pi-mode';
import { redirect } from 'next/navigation';
import { getCurrentUser, homeForRole } from '@/lib/auth';

export default async function RegisterPage() {
  const { t } = await getI18n();
  const pi = piConfig();
  if (isPiOnly()) redirect('/login');
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card p-6">
        <h1 className="text-xl font-black text-ink-900">{t('register_title')}</h1>
        <p className="mt-1 text-xs text-ink-500">{t('tagline')}</p>
        <div className="mt-6">
          <RegisterForm
            labels={{
              name: t('name'),
              email: t('email'),
              password: t('password'),
              accountType: t('account_type'),
              asCustomer: t('as_customer'),
              asSeller: t('as_seller'),
              storeName: t('store_name'),
              cta: t('register_cta'),
              haveAccount: t('have_account'),
              login: t('login_cta'),
            }}
          />
        </div>
        {pi.enabled && (
          <div className="mt-5">
            <div className="flex items-center gap-3 text-[11px] font-bold text-ink-400">
              <span className="h-px flex-1 bg-ink-200" />
              {t('pi_or')}
              <span className="h-px flex-1 bg-ink-200" />
            </div>
            <div className="mt-4">
              <PiSignInButton
                sandbox={pi.sandbox}
                labels={{
                  cta: t('pi_sign_in'),
                  working: t('pi_sign_in_working'),
                  error: t('pi_sign_in_error'),
                  hint: t('pi_browser_hint'),
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
