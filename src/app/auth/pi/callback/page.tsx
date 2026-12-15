import { getI18n } from '@/lib/i18n';
import PiOAuthCallback from '@/components/PiOAuthCallback';

export const dynamic = 'force-dynamic';

export default async function PiOAuthCallbackPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="card p-6">
        <h1 className="text-xl font-black text-ink-900">{t('login_title')}</h1>
        <PiOAuthCallback
          labels={{
            working: t('pi_oauth_working'),
            error: t('pi_oauth_error'),
            cancelled: t('pi_oauth_cancelled'),
            back: t('pi_oauth_back'),
          }}
        />
      </div>
    </div>
  );
}
