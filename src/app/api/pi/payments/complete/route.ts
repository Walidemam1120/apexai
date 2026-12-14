import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { markOrderPaid, piCompletePayment, piConfig, piGetPayment, piMetadataOrderId } from '@/lib/pi';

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
  const orderId = piMetadataOrderId(payment);
  if (!orderId) return fail('payment_mismatch', 409, undefined, { step: 'metadata', paymentId });

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.customerId !== user.id) return fail('not_found', 404, undefined, { orderId, paymentId });
  if (payment.user_uid && payment.user_uid !== user.piUid) {
    return fail('payment_mismatch', 409, undefined, { step: 'user_uid', paymentId, orderId });
  }
  if (order.paidAt) return NextResponse.json({ ok: true, alreadyPaid: true, orderId });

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
  }

  await markOrderPaid({ orderId, paymentId, txid: payment.transaction?.txid ?? txid });
  return NextResponse.json({ ok: true, orderId });
}
