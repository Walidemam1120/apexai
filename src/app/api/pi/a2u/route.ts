import { NextResponse } from 'next/server';
import PiNetwork from 'pi-backend';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * One Testnet App-to-User payout to a Pioneer who signed in with Pi.
 *
 * Pi's A2U flow is three steps: create the payment, sign a Testnet transaction
 * with the app wallet's secret seed and submit it, then tell Pi the txid. Pi
 * itself supplies the sender address and the recipient wallet (the recipient
 * must have granted the wallet_address scope), so the only inputs here are the
 * Pioneer's uid and the amount.
 *
 * PI_WALLET_SEED stays on the server: never logged, never returned.
 */
const MEMO = 'apexai Testnet payout';

function amount(): number {
  const raw = Number((process.env.PI_A2U_AMOUNT ?? '').trim());
  if (!Number.isFinite(raw) || raw <= 0 || raw > 1000) return 0.01;
  return Math.round(raw * 1e7) / 1e7;
}

/** Only Pi's own message is kept; the axios error also carries the API key. */
function describe(error: unknown): string {
  const err = error as { message?: unknown; response?: { data?: unknown } };
  const data = err.response?.data as { error?: unknown; message?: unknown } | undefined;
  const detail =
    typeof data?.error === 'string' ? data.error : typeof data?.message === 'string' ? data.message : '';
  const base = typeof err.message === 'string' ? err.message : 'unknown_error';
  return (detail || base).slice(0, 160);
}

export async function POST(request: Request) {
  const back = (status: string) =>
    NextResponse.redirect(new URL(`/admin/a2u?r=${status}`, request.url), 303);

  const admin = await getCurrentUser();
  if (!admin || admin.role !== 'admin') {
    return NextResponse.redirect(new URL('/login?next=/admin', request.url), 303);
  }

  const form = await request.formData();
  const uid = String(form.get('uid') ?? '').trim();
  if (!uid) return back('no_uid');

  const apiKey = (process.env.PI_API_KEY ?? '').trim();
  const seed = (process.env.PI_WALLET_SEED ?? '').trim();
  if (!apiKey || !seed) return back('no_config');

  try {
    const pi = new PiNetwork(apiKey, seed);
    const raw = (await pi.getIncompleteServerPayments()) as unknown as Array<{ identifier: string; user_uid: string; direction: string }> | { incomplete_server_payments?: Array<{ identifier: string; user_uid: string; direction: string }> };
    const opens = Array.isArray(raw) ? raw : raw.incomplete_server_payments ?? [];
    for (const open of opens) {
      if (open.user_uid !== uid || open.direction !== 'app_to_user') continue;
      try {
        await pi.completePayment(open.identifier, await pi.submitPayment(open.identifier));
      } catch {
        await pi.cancelPayment(open.identifier).catch(() => undefined);
      }
  }
    const paymentId = await pi.createPayment({
      amount: amount(),
      memo: MEMO,
      metadata: { kind: 'a2u_test', uid },
      uid,
    });
    const txid = await pi.submitPayment(paymentId);
    const payment = await pi.completePayment(paymentId, txid);
    const verified =
      payment?.status?.developer_completed === true && payment?.status?.transaction_verified === true;
    return back(verified ? 'ok' : 'unverified');
  } catch (error) {
    const message = describe(error);
    console.error('[a2u] payout failed', message);
    return back(`failed:${encodeURIComponent(message).slice(0, 120)}`);
  }
}
