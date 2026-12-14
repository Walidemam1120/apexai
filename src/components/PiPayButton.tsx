'use client';

import { useEffect, useState } from 'react';
import { initPi, isPiNetEmbed } from '@/lib/pi-client';

type StepFailure = { code: string; upstream?: number; message?: string };

export default function PiPayButton({
  orderId,
  amount,
  sandbox,
  labels,
}: {
  orderId: string;
  amount: string;
  sandbox: boolean;
  labels: {
    cta: string;
    working: string;
    error: string;
    cancelled: string;
    memo: string;
    hint: string;
    loginRequired: string;
    keyIssue: string;
    mismatch: string;
    pinet: string;
  };
}) {
  const [state, setState] = useState<'idle' | 'working' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [detail, setDetail] = useState('');
  const [hint, setHint] = useState('');
  const [pinet, setPinet] = useState(false);
  const [appUrl, setAppUrl] = useState('');

  useEffect(() => {
    setPinet(isPiNetEmbed());
    setAppUrl(window.location.origin);
  }, []);

  function messageFor(failure: StepFailure): string {
    if (failure.message && failure.message.includes('PiNet')) return labels.pinet;
    switch (failure.code) {
      case 'pi_login_required':
        return labels.loginRequired;
      case 'pi_unavailable':
        return labels.keyIssue;
      case 'payment_mismatch':
      case 'amount_mismatch':
      case 'not_verified':
      case 'payment_cancelled':
      case 'order_closed':
        return labels.mismatch;
      default:
        return labels.error;
    }
  }

  function detailFor(failure: StepFailure): string {
    if (!failure || !failure.code) return '';
    const parts = [failure.code];
    if (failure.upstream) parts.push(String(failure.upstream));
    if (failure.message) parts.push(failure.message);
    return parts.join(' · ').slice(0, 160);
  }

  async function readFailure(response: Response): Promise<StepFailure> {
    const data = (await response.json().catch(() => ({}))) as { error?: string; upstream?: number };
    return { code: data.error || `http_${response.status}`, upstream: data.upstream };
  }

  async function pay() {
    setState('working');
    setMessage('');
    setDetail('');
    setHint('');
    const hintTimer = setTimeout(() => setHint(labels.hint), 20000);
    try {
      const sdk = await initPi(sandbox);
      // The SDK only allows createPayment after the Pioneer consented to the
      // payments scope in this page, and the token is re-verified server-side so
      // approve/complete run as the same Pi identity.
      const auth = await sdk.authenticate(['payments', 'username'], (payment) => {
        void fetch('/api/pi/payments/incomplete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentId: payment.identifier }),
        });
      });
      const session = await fetch('/api/pi/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: auth.accessToken }),
      });
      if (!session.ok) throw (await readFailure(session)) as StepFailure;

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
                .then(async (response) => {
                  if (!response.ok) reject(await readFailure(response));
                })
                .catch(() => reject({ code: 'approve_failed' } as StepFailure));
            },
            onReadyForServerCompletion: (paymentId, txid) => {
              void fetch('/api/pi/payments/complete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ paymentId, txid }),
              })
                .then(async (response) => {
                  if (response.ok) resolve();
                  else reject(await readFailure(response));
                })
                .catch(() => reject({ code: 'complete_failed' } as StepFailure));
            },
            onCancel: () => reject({ code: 'cancelled' } as StepFailure),
            onError: (error) =>
              reject({
                code: 'sdk_error',
                message: error instanceof Error ? error.message : undefined,
              } as StepFailure),
          },
        );
      });
      window.location.reload();
    } catch (error) {
      const failure = (error ?? {}) as StepFailure;
      setState('error');
      setMessage(failure.code === 'cancelled' ? labels.cancelled : messageFor(failure));
      setDetail(detailFor(failure));
    } finally {
      clearTimeout(hintTimer);
    }
  }

  if (pinet) {
    return (
      <div className="space-y-1.5 rounded-xl bg-amber-50 px-3.5 py-3">
        <p className="text-xs font-bold leading-relaxed text-amber-800">{labels.pinet}</p>
        {appUrl && (
          <p className="text-[11px] font-semibold text-amber-700" dir="ltr">
            {appUrl}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={pay} disabled={state === 'working'} className="btn-accent w-full">
        {state === 'working' ? labels.working : labels.cta}
      </button>
      {hint && <p className="text-[11px] leading-relaxed text-ink-400">{hint}</p>}
      {state === 'error' && (
        <div className="rounded-lg bg-rose-50 px-3 py-2">
          <p className="text-xs font-bold text-rose-600">{message}</p>
          {detail && <p className="mt-0.5 text-[10px] font-semibold text-rose-400">{detail}</p>}
        </div>
      )}
    </div>
  );
}
