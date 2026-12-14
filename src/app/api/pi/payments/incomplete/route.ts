import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import {
  markOrderPaid,
  piApprovePayment,
  piCompletePayment,
  piConfig,
  piGetPayment,
  piMetadataOrderId,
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
  const orderId = piMetadataOrderId(payment);
  const order = orderId ? await prisma.order.findUnique({ where: { id: orderId } }) : null;
  if (!order || order.customerId !== user.id) return fail('not_found', 404, undefined, { orderId, paymentId });
  if (payment.user_uid && payment.user_uid !== user.piUid) {
    return fail('payment_mismatch', 409, undefined, { step: 'user_uid', paymentId, orderId });
  }
  if (order.paidAt) return NextResponse.json({ ok: true, paid: true, orderId });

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
    await markOrderPaid({ orderId: order.id, paymentId, txid: payment.transaction.txid });
    return NextResponse.json({ ok: true, paid: true, orderId });
  }

  return NextResponse.json({ ok: true, paid: false, orderId });
}
