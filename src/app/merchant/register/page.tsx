import { redirect } from 'next/navigation';
import { getI18n } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { EGYPT_GOVERNORATES, merchantStoreFor } from '@/lib/merchant';
import MerchantRegisterForm from '@/components/MerchantRegisterForm';
import { CheckIcon, StoreIcon } from '@/components/StoreIcons';

export default async function MerchantRegisterPage() {
  const { t } = await getI18n();
  const user = await requireUser('/merchant/register');
  const store = await merchantStoreFor(user.id);
  if (store) redirect('/merchant');

  return (
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="card bg-ink-950 p-6 text-white">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white">
          <StoreIcon />
        </span>
        <h2 className="mt-4 text-xl font-black leading-snug">{t('merchant_register_title')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-300">{t('merchant_register_sub')}</p>
        <ul className="mt-5 space-y-2.5 text-xs font-semibold text-ink-200">
          {[t('merchant_register_point_1'), t('merchant_register_point_2'), t('merchant_register_point_3')].map((point) => (
            <li key={point} className="flex items-start gap-2">
              <span className="mt-0.5 text-signal-400">
                <CheckIcon />
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card p-5 md:p-6">
        <MerchantRegisterForm
          governorates={EGYPT_GOVERNORATES}
          labels={{
            storeName: t('store_name'),
            storeNamePlaceholder: t('merchant_store_name_placeholder'),
            description: t('merchant_store_description'),
            descriptionPlaceholder: t('merchant_store_description_placeholder'),
            contactPhone: t('merchant_contact_phone'),
            contactPhonePlaceholder: t('merchant_contact_phone_placeholder'),
            governorate: t('merchant_governorate'),
            governoratePlaceholder: t('merchant_governorate_placeholder'),
            submit: t('merchant_register_submit'),
          }}
        />
      </div>
    </div>
  );
}
