'use client';

import { useActionState } from 'react';
import { createCategory, type AdminState } from '@/app/actions/admin';
import SubmitButton from './SubmitButton';

export default function CategoryForm({
  labels,
}: {
  labels: { nameAr: string; nameEn: string; cta: string };
}) {
  const [state, formAction] = useActionState<AdminState, FormData>(createCategory, {});
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="min-w-40 flex-1">
        <label className="label" htmlFor="nameAr">
          {labels.nameAr}
        </label>
        <input id="nameAr" name="nameAr" className="input" required />
      </div>
      <div className="min-w-40 flex-1">
        <label className="label" htmlFor="nameEn">
          {labels.nameEn}
        </label>
        <input id="nameEn" name="nameEn" className="input" />
      </div>
      <SubmitButton label={labels.cta} className="btn-primary" />
      {state.error && <p className="text-xs font-bold text-rose-600">{state.error}</p>}
      {state.ok && <p className="text-xs font-bold text-emerald-600">OK</p>}
    </form>
  );
}
