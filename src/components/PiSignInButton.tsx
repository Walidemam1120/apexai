'use client';

import { useState } from 'react';
import { initPi } from '@/lib/pi-client';

export default function PiSignInButton({
  sandbox,
  next,
  labels,
}: {
  sandbox: boolean;
  next?: string;
  labels: { cta: string; working: string; error: string; hint: string };
}) {
  const [state, setState] = useState<'idle' | 'working' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [hint, setHint] = useState('');

  async function signIn() {
    setState('working');
    setMessage('');
    setHint('');
    const hintTimer = setTimeout(() => setHint(labels.hint), 20000);
    try {
      const sdk = await initPi(sandbox);
      const auth = await sdk.authenticate(['username', 'payments'], (payment) => {
        , 'wallet_address'
        void fetch('/api/pi/payments/incomplete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentId: payment.identifier }),
        });
      });
      const response = await fetch('/api/pi/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: auth.accessToken }),
      });
      const data = (await response.json().catch(() => ({}))) as { redirect?: string };
      if (!response.ok) throw new Error('pi_auth_failed');
      window.location.assign(next && next.startsWith('/') ? next : data.redirect || '/');
    } catch {
      setState('error');
      setMessage(labels.error);
    } finally {
      clearTimeout(hintTimer);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={signIn} disabled={state === 'working'} className="btn-ghost w-full">
        {state === 'working' ? labels.working : labels.cta}
      </button>
      {hint && <p className="text-[11px] leading-relaxed text-ink-400">{hint}</p>}
      {state === 'error' && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{message}</p>
      )}
    </div>
  );
}
