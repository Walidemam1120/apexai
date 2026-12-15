'use client';

import { useActionState } from 'react';
import { registerMerchant, type MerchantState } from '@/app/actions/merchant';
import SubmitButton from './SubmitButton';

export default function MerchantRegisterForm({
  governorates,
  labels,
}: {
  governorates: string[];
  labels: {
    storeName: string;
    storeNamePlaceholder: string;
    description: string;
    descriptionPlaceholder: string;
    contactPhone: string;
    contactPhonePlaceholder: string;
    governorate: string;
    governoratePlaceholder: string;
    submit: string;
  };
}) {
  const [state, formAction] = useActionState<MerchantState, FormData>(registerMerchant, {});

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="storeName">
          {labels.storeName}
        </label>
        <input
          id="storeName"
          name="storeName"
          className="input"
          placeholder={labels.storeNamePlaceholder}
          maxLength={60}
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="description">
          {labels.description}
        </label>
        <textarea
          id="description"
          name="description"
          className="input min-h-24"
          placeholder={labels.descriptionPlaceholder}
          maxLength={600}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="contactPhone">
            {labels.contactPhone}
          </label>
          <input
            id="contactPhone"
            name="contactPhone"
            type="tel"
            inputMode="tel"
            dir="ltr"
            className="input text-start"
            placeholder={labels.contactPhonePlaceholder}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="governorate">
            {labels.governorate}
          </label>
          <select id="governorate" name="governorate" className="input" defaultValue="" required>
            <option value="" disabled>
              {labels.governoratePlaceholder}
            </option>
            {governorates.map((governorate) => (
              <option key={governorate} value={governorate}>
                {governorate}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state.error && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{state.error}</p>
      )}

      <SubmitButton label={labels.submit} className="btn-primary w-full sm:w-auto" />
    </form>
  );
}
