'use client';

import { useState } from 'react';
import { initPi } from '@/lib/pi-client';

export default function PiPayButton({
  orderId,
  amount,
  sandbox,
  labels,
}: {
  orderId: string;
  amount: string;
  sandbox: boolean;
  labels: { cta: string; working: string; error: string; cancelled: string; memo: string; hint: string };
}) {
  const [state, setState] = useState<'idle' | 'working' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [hint, setHint] = useState('');

  async function pay() {
    setState('working');
    setMessage('');
    setHint('');
    const hintTimer = setTimeout(() => setHint(labels.hint), 20000);
    try {
      const sdk = await initPi(sandbox);
      await new Promise<void>((resolve, reject) => {
        sdk.createPayment(
          { amount: Number(amount), memo: labels.memo, metadata: { orderId } },
          {
            onReadyForServerApproval: (paymentId) => {
              void fetch('/api/pi/payments/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId, paymentId }),
              })
                .then((response) => {
                  if (!response.ok) reject(new Error('approve_failed'));
                })
                .catch(() => reject(new Error('approve_failed')));
            },
            onReadyForServerCompletion: (paymentId, txid) => {
              void fetch('/api/pi/payments/complete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ paymentId, txid }),
              })
                .then((response) => {
                  if (response.ok) resolve();
                  else reject(new Error('complete_failed'));
                })
                .catch(() => reject(new Error('complete_failed')));
            },
            onCancel: () => reject(new Error('cancelled')),
            onError: () => reject(new Error('payment_failed')),
          },
        );
      });
      window.location.reload();
    } catch (error) {
      setState('error');
      setMessage(error instanceof Error && error.message === 'cancelled' ? labels.cancelled : labels.error);
    } finally {
      clearTimeout(hintTimer);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={pay} disabled={state === 'working'} className="btn-accent w-full">
        {state === 'working' ? labels.working : labels.cta}
      </button>
      {hint && <p className="text-[11px] leading-relaxed text-ink-400">{hint}</p>}
      {state === 'error' && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{message}</p>
      )}
    </div>
  );
}
