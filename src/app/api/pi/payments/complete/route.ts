import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isCheckoutHeld } from '@/lib/pi-mode';
import {
  markOrderPaid,
  piCompletePayment,
  piConfig,
  piGetPayment,
  piPaymentExecuted,
  reserveOrderPayment,
  validatePiPayment,
} from '@/lib/pi';

export const dynamic = 'force-dynamic';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function fail(code: string, status: number, upstream?: number, detail: Record<string, unknown> = {}) {
  console.warn('[pi] complete failed', JSON.stringify({ code, status, upstream, ...detail }));
  return NextResponse.json(upstream ? { error: code, upstream } : { error: code }, { status });
}

/**
 * Phase III of the Pi payment flow. The order is marked paid only when Pi
 * itself confirms the payment is complete and its blockchain transaction is
 * verified; a non-200 from Pi leaves the order untouched.
 *
 * Checkout hold: a payment that has not executed on-chain yet is a new
 * payment and is refused while held. A payment that already executed (funds
 * moved) is always completed and recorded, hold or not, so a Pioneer's money
 * is never left dangling.
 */
export async function POST(request: Request) {
  const config = piConfig();
  if (!config.enabled) return fail('pi_disabled', 503);

  const user = await getCurrentUser();
  if (!user) return fail('login_required', 401);
  if (!user.piUid) return fail('pi_login_required', 403);

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return fail('invalid_body', 400);
  }
  const paymentId = text((body as { paymentId?: unknown } | null)?.paymentId);
  const txid = text((body as { txid?: unknown } | null)?.txid);
  if (!paymentId || !txid) return fail('invalid_request', 400);

  const fetched = await piGetPayment(paymentId);
  if (!fetched.ok) return fail('pi_unavailable', 502, fetched.status, { step: 'get', paymentId });

  let payment = fetched.data;
  const check = await validatePiPayment({ payment, user });
  if (!check.ok) {
    if (check.alreadyPaid) return NextResponse.json({ ok: true, alreadyPaid: true, orderId: check.orderId });
    return fail(check.code, check.status, undefined, { step: check.step, paymentId, orderId: check.orderId });
  }
  const orderId = check.orderId;

  if (isCheckoutHeld() && !piPaymentExecuted(payment)) {
    return fail('checkout_held', 503, undefined, { step: 'hold', paymentId, orderId });
  }
  if (payment.transaction?.txid && payment.transaction.txid !== txid) {
    return fail('payment_mismatch', 409, undefined, { step: 'txid', paymentId, orderId });
  }

  if (!(await reserveOrderPayment(orderId, paymentId))) {
    return fail('payment_reserved', 409, undefined, { step: 'reservation', paymentId, orderId });
  }

  if (!(payment.status.developer_completed && payment.status.transaction_verified)) {
    const completed = await piCompletePayment(paymentId, txid);
    if (!completed.ok) return fail('pi_unavailable', 502, completed.status, { step: 'complete', paymentId, orderId });
    payment = completed.data;
    if (!payment.status.developer_completed || !payment.status.transaction_verified) {
      return fail('not_verified', 502, undefined, {
        step: 'verify',
        paymentId,
        orderId,
        status: payment.status,
        transaction: payment.transaction,
      });
    }
    // Re-validate what Pi returned after completion before marking paid.
    const recheck = await validatePiPayment({ payment, user, expectedOrderId: orderId });
    if (!recheck.ok && !recheck.alreadyPaid) {
      return fail(recheck.code, recheck.status, undefined, { step: recheck.step, paymentId, orderId });
    }
  }

  const marked = await markOrderPaid({ orderId, paymentId, txid: payment.transaction?.txid ?? txid });
  if (!marked.ok) return fail('mark_paid_failed', 409, undefined, { step: 'mark_paid', paymentId, orderId });
  return NextResponse.json({ ok: true, orderId, alreadyPaid: marked.alreadyPaid });
}
