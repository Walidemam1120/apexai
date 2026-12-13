import { getI18n } from '@/lib/i18n';
import RegisterForm from '@/components/RegisterForm';
import { redirect } from 'next/navigation';
import { getCurrentUser, homeForRole } from '@/lib/auth';

export default async function RegisterPage() {
  const { t } = await getI18n();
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
      </div>
    </div>
  );
}
