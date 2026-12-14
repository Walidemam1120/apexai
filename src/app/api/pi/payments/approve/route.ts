import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { piApprovePayment, piConfig, piGetPayment, piMetadataOrderId } from '@/lib/pi';

export const dynamic = 'force-dynamic';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function sameAmount(a: number, b: number): boolean {
  return Number(a).toFixed(7) === Number(b).toFixed(7);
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
  const orderId = text((body as { orderId?: unknown } | null)?.orderId);
  const paymentId = text((body as { paymentId?: unknown } | null)?.paymentId);
  if (!orderId || !paymentId) return fail('invalid_request', 400);

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.customerId !== user.id) return fail('not_found', 404, undefined, { orderId });
  if (order.status === 'cancelled' || order.status === 'delivered') {
    return fail('order_closed', 409, undefined, { orderId, status: order.status });
  }
  if (order.paidAt) return NextResponse.json({ ok: true, alreadyPaid: true });

  const fetched = await piGetPayment(paymentId);
  if (!fetched.ok) return fail('pi_unavailable', 502, fetched.status, { step: 'get', paymentId, orderId });
  const payment = fetched.data;

  if (piMetadataOrderId(payment) !== orderId) {
    return fail('payment_mismatch', 409, undefined, { step: 'metadata', paymentId, orderId });
  }
  // Fields are compared only when Pi sends them; the order ownership check above
  // is what binds the payment to this user.
  if (payment.user_uid && payment.user_uid !== user.piUid) {
    return fail('payment_mismatch', 409, undefined, { step: 'user_uid', paymentId, orderId });
  }
  if (payment.direction && payment.direction !== 'user_to_app') {
    return fail('payment_mismatch', 409, undefined, { step: 'direction', paymentId, orderId });
  }
  // The order carries the amount to charge: the snapshotted Pi amount on a
  // Pi-only order, otherwise the small Testnet test amount from the environment.
  const expectedAmount = order.piAmount ? Number(order.piAmount) : Number(config.paymentAmount);
  if (typeof payment.amount !== 'number' || !sameAmount(payment.amount, expectedAmount)) {
    return fail('amount_mismatch', 409, undefined, {
      step: 'amount',
      paymentId,
      orderId,
      amount: payment.amount,
      expected: expectedAmount,
    });
  }
  if (payment.status.cancelled || payment.status.user_cancelled) {
    return fail('payment_cancelled', 409, undefined, { step: 'status', paymentId, orderId });
  }

  if (!payment.status.developer_approved) {
    const approved = await piApprovePayment(paymentId);
    if (!approved.ok) return fail('pi_unavailable', 502, approved.status, { step: 'approve', paymentId, orderId });
  }

  return NextResponse.json({ ok: true });
}
