import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isCheckoutHeld } from '@/lib/pi-mode';
import {
  piApprovePayment,
  piConfig,
  piGetPayment,
  reserveOrderPayment,
  validatePiPayment,
} from '@/lib/pi';

export const dynamic = 'force-dynamic';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Records which step failed with its HTTP code so the failure is diagnosable
 * from the deployment logs. The API key and access tokens are never logged or
 * returned; only step names, ids and upstream status codes.
 */
function fail(code: string, status: number, upstream?: number, detail: Record<string, unknown> = {}) {
  console.warn('[pi] approve failed', JSON.stringify({ code, status, upstream, ...detail }));
  return NextResponse.json(upstream ? { error: code, upstream } : { error: code }, { status });
}

/**
 * Phase I of the Pi payment flow: the SDK handed us a paymentId, and the server
 * approves it with Pi so the Pioneer can sign the transaction. Nothing is
 * granted here; the order is only marked paid by the complete endpoint.
 *
 * Approving starts a NEW payment, so the checkout hold blocks it outright:
 * while held, no existing order can be paid either.
 */
export async function POST(request: Request) {
  const config = piConfig();
  if (!config.enabled) return fail('pi_disabled', 503);
  if (isCheckoutHeld()) return fail('checkout_held', 503);

  const user = await getCurrentUser();
  if (!user) return fail('login_required', 401);
  if (!user.piUid) return fail('pi_login_required', 403);

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return fail('invalid_body', 400);
  }
  const orderId = text((body as { orderId?: unknown } | null)?.orderId);
  const paymentId = text((body as { paymentId?: unknown } | null)?.paymentId);
  if (!orderId || !paymentId) return fail('invalid_request', 400);

  const fetched = await piGetPayment(paymentId);
  if (!fetched.ok) return fail('pi_unavailable', 502, fetched.status, { step: 'get', paymentId, orderId });
  const payment = fetched.data;

  const check = await validatePiPayment({ payment, user, expectedOrderId: orderId });
  if (!check.ok) {
    if (check.alreadyPaid) return NextResponse.json({ ok: true, alreadyPaid: true });
    return fail(check.code, check.status, undefined, { step: check.step, paymentId, orderId });
  }

  // Claim this payment for the order before approving, so a second concurrent
  // payment for the same order is rejected instead of double-charging.
  if (!(await reserveOrderPayment(orderId, paymentId))) {
    return fail('payment_reserved', 409, undefined, { step: 'reservation', paymentId, orderId });
  }

  if (!payment.status.developer_approved) {
    const approved = await piApprovePayment(paymentId);
    if (!approved.ok) return fail('pi_unavailable', 502, approved.status, { step: 'approve', paymentId, orderId });
  }

  return NextResponse.json({ ok: true });
}
