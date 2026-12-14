'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { login, type AuthState } from '@/app/actions/auth';
import SubmitButton from './SubmitButton';

export default function LoginForm({
  labels,
  next,
}: {
  labels: { email: string; password: string; cta: string; noAccount: string; register: string };
  next?: string;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(login, {});
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ''} />
      <div>
        <label className="label" htmlFor="email">
          {labels.email}
        </label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">
          {labels.password}
        </label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{state.error}</p>}
      <SubmitButton label={labels.cta} className="btn-primary w-full" />
      <p className="text-center text-xs text-ink-500">
        {labels.noAccount}{' '}
        <Link href="/register" className="font-bold text-signal-600 underline">
          {labels.register}
        </Link>
      </p>
    </form>
  );
}
