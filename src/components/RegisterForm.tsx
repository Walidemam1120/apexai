'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { register, type AuthState } from '@/app/actions/auth';
import SubmitButton from './SubmitButton';

export default function RegisterForm({
  labels,
}: {
  labels: {
    name: string;
    email: string;
    password: string;
    accountType: string;
    asCustomer: string;
    asSeller: string;
    storeName: string;
    cta: string;
    haveAccount: string;
    login: string;
  };
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(register, {});
  const [role, setRole] = useState<'customer' | 'seller'>('customer');

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="name">
          {labels.name}
        </label>
        <input id="name" name="name" className="input" required />
      </div>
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
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required />
      </div>
      <div>
        <span className="label">{labels.accountType}</span>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['customer', labels.asCustomer],
              ['seller', labels.asSeller],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-bold transition-colors ${
                role === value ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-700'
              }`}
            >
              <input
                type="radio"
                name="role"
                value={value}
                checked={role === value}
                onChange={() => setRole(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </div>
      {role === 'seller' && (
        <div>
          <label className="label" htmlFor="storeName">
            {labels.storeName}
          </label>
          <input id="storeName" name="storeName" className="input" required />
        </div>
      )}
      {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{state.error}</p>}
      <SubmitButton label={labels.cta} className="btn-primary w-full" />
      <p className="text-center text-xs text-ink-500">
        {labels.haveAccount}{' '}
        <Link href="/login" className="font-bold text-signal-600 underline">
          {labels.login}
        </Link>
      </p>
    </form>
  );
}
