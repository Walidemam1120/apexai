import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { isCheckoutHeld } from '@/lib/pi-mode';
import {
  markOrderPaid,
  piApprovePayment,
  piCompletePayment,
  piConfig,
  piGetPayment,
  piMetadataOrderId,
  piPaymentExecuted,
  reserveOrderPayment,
  validatePiPayment,
} from '@/lib/pi';

export const dynamic = 'force-dynamic';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function fail(code: string, status: number, upstream?: number, detail: Record<string, unknown> = {}) {
  console.warn('[pi] incomplete failed', JSON.stringify({ code, status, upstream, ...detail }));
  return NextResponse.json(upstream ? { error: code, upstream } : { error: code }, { status });
}

/**
 * Called from the SDK's onIncompletePaymentFound: a payment reached the
 * blockchain but was never completed by us. Finish it server-side so the
 * Pioneer can start a new payment.
 *
 * Same validation and checkout-hold rules as approve/complete: while held,
 * only a payment that already executed on-chain is resolved (completed and
 * recorded); approving a not-yet-executed payment is a new payment and waits
 * for the hold to lift.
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
  if (!paymentId) return fail('invalid_request', 400);

  const fetched = await piGetPayment(paymentId);
  if (!fetched.ok) return fail('pi_unavailable', 502, fetched.status, { step: 'get', paymentId });

  let payment = fetched.data;

  // A cancelled payment that holds this order's reservation: release it so the
  // customer can retry with a fresh payment instead of being stuck forever.
  if (payment.status.cancelled || payment.status.user_cancelled) {
    const orderId = piMetadataOrderId(payment);
    if (orderId && payment.user_uid === user.piUid) {
      await prisma.order.updateMany({
        where: { id: orderId, customerId: user.id, paidAt: null, piPaymentId: paymentId },
        data: { piPaymentId: null },
      });
    }
    return NextResponse.json({ ok: true, paid: false, cancelled: true, orderId });
  }

  const check = await validatePiPayment({ payment, user });
  if (!check.ok) {
    if (check.alreadyPaid) return NextResponse.json({ ok: true, paid: true, orderId: check.orderId });
    return fail(check.code, check.status, undefined, { step: check.step, paymentId, orderId: check.orderId });
  }
  const orderId = check.orderId;
  const executed = piPaymentExecuted(payment);

  if (isCheckoutHeld() && !executed) {
    return fail('checkout_held', 503, undefined, { step: 'hold', paymentId, orderId });
  }

  if (!(await reserveOrderPayment(orderId, paymentId))) {
    return fail('payment_reserved', 409, undefined, { step: 'reservation', paymentId, orderId });
  }

  if (!payment.status.developer_approved) {
    const approved = await piApprovePayment(paymentId);
    if (!approved.ok) return fail('pi_unavailable', 502, approved.status, { step: 'approve', paymentId, orderId });
    payment = approved.data;
  }

  const txid = payment.transaction?.txid;
  if (txid && !payment.status.developer_completed) {
    const completed = await piCompletePayment(paymentId, txid);
    if (!completed.ok) return fail('pi_unavailable', 502, completed.status, { step: 'complete', paymentId, orderId });
    payment = completed.data;
  }

  if (payment.status.developer_completed && payment.status.transaction_verified && payment.transaction?.txid) {
    const recheck = await validatePiPayment({ payment, user, expectedOrderId: orderId });
    if (!recheck.ok && !recheck.alreadyPaid) {
      return fail(recheck.code, recheck.status, undefined, { step: recheck.step, paymentId, orderId });
    }
    const marked = await markOrderPaid({ orderId, paymentId, txid: payment.transaction.txid });
    if (!marked.ok) return fail('mark_paid_failed', 409, undefined, { step: 'mark_paid', paymentId, orderId });
    return NextResponse.json({ ok: true, paid: true, orderId });
  }

  return NextResponse.json({ ok: true, paid: false, orderId });
}
