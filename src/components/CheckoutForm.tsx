'use client';

import { useActionState } from 'react';
import { placeOrder, type CheckoutState } from '@/app/actions/orders';
import SubmitButton from './SubmitButton';

export default function CheckoutForm({
  defaultAddress,
  defaultPhone,
  piOnly = false,
  piPayLabel,
  labels,
}: {
  defaultAddress: string;
  defaultPhone: string;
  piOnly?: boolean;
  piPayLabel?: string;
  labels: { address: string; phone: string; payment: string; cod: string; cta: string; note: string };
}) {
  const [state, formAction] = useActionState<CheckoutState, FormData>(placeOrder, {});
  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="address">
          {labels.address}
        </label>
        <textarea id="address" name="address" className="input min-h-24" defaultValue={defaultAddress} required />
      </div>
      <div>
        <label className="label" htmlFor="phone">
          {labels.phone}
        </label>
        <input id="phone" name="phone" className="input" defaultValue={defaultPhone} inputMode="tel" required />
      </div>
      <div>
        <span className="label">{labels.payment}</span>
        <div className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm font-bold text-ink-800">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {piOnly ? piPayLabel ?? labels.payment : labels.cod}
        </div>
      </div>
      {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{state.error}</p>}
      <SubmitButton label={labels.cta} className="btn-accent w-full" />
      <p className="text-center text-[11px] text-ink-400">{labels.note}</p>
    </form>
  );
}
