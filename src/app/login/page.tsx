import { getI18n } from '@/lib/i18n';
import LoginForm from '@/components/LoginForm';
import PiSignInButton from '@/components/PiSignInButton';
import PiOAuthSignInButton from '@/components/PiOAuthSignInButton';
import { piConfig } from '@/lib/pi';
import { isPiOnly } from '@/lib/pi-mode';
import { piOAuthConfigured } from '@/lib/pi-oauth';
import { redirect } from 'next/navigation';
import { getCurrentUser, homeForRole } from '@/lib/auth';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const { t } = await getI18n();
  const pi = piConfig();
  const piOnly = isPiOnly();
  const oauthReady = piOAuthConfigured();
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card p-6">
        <h1 className="text-xl font-black text-ink-900">{t('login_title')}</h1>
        <p className="mt-1 text-xs text-ink-500">{t('tagline')}</p>
        <div className="mt-6">
          {piOnly && (
            <p className="mb-4 rounded-xl bg-ink-50 px-3.5 py-2.5 text-xs font-bold text-ink-600">
              {t('pi_only_login_note')}
            </p>
          )}
          {!piOnly && <LoginForm
            next={next}
            labels={{
              email: t('email'),
              password: t('password'),
              cta: t('login_cta'),
              noAccount: t('no_account'),
              register: t('register_cta'),
            }}
          />}
          {piOnly && !pi.enabled && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-600">{t('pi_only_no_key')}</p>
          )}
        </div>
        {pi.enabled && (
          <div className={piOnly ? 'mt-1' : 'mt-5'}>
            {!piOnly && (
              <div className="flex items-center gap-3 text-[11px] font-bold text-ink-400">
                <span className="h-px flex-1 bg-ink-200" />
                {t('pi_or')}
                <span className="h-px flex-1 bg-ink-200" />
              </div>
            )}
            <div className="mt-4">
              <PiSignInButton
                sandbox={pi.sandbox}
                next={next}
                labels={{
                  cta: t('pi_sign_in'),
                  working: t('pi_sign_in_working'),
                  error: t('pi_sign_in_error'),
                  hint: t('pi_browser_hint'),
                }}
              />
              {oauthReady && (
                <div className="mt-2">
                  <PiOAuthSignInButton next={next} label={t('pi_oauth_cta')} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
