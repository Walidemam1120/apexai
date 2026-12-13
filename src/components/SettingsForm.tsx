'use client';

import { useActionState } from 'react';
import { saveSettings, type AdminState } from '@/app/actions/admin';
import SubmitButton from './SubmitButton';

export default function SettingsForm({
  currentRate,
  labels,
}: {
  currentRate: string;
  labels: { label: string; cta: string };
}) {
  const [state, formAction] = useActionState<AdminState, FormData>(saveSettings, {});
  return (
    <form action={formAction} className="max-w-xs space-y-3">
      <div>
        <label className="label" htmlFor="commissionRate">
          {labels.label}
        </label>
        <input
          id="commissionRate"
          name="commissionRate"
          type="number"
          step="0.01"
          min="0"
          max="100"
          defaultValue={currentRate}
          className="input"
          required
        />
      </div>
      <SubmitButton label={labels.cta} className="btn-primary" />
      {state.error && <p className="text-xs font-bold text-rose-600">{state.error}</p>}
      {state.ok && <p className="text-xs font-bold text-emerald-600">✓</p>}
    </form>
  );
}
