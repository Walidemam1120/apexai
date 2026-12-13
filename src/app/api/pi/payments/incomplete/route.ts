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

/**
 * Called from the SDK's onIncompletePaymentFound: a payment reached the
 * blockchain but was never completed by us. Finish it server-side so the
 * Pioneer can start a new payment.
 */
export async function POST(request: Request) {
  const config = piConfig();
  if (!config.enabled) return NextResponse.json({ error: 'pi_disabled' }, { status: 503 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'login_required' }, { status: 401 });
  if (!user.piUid) return NextResponse.json({ error: 'pi_login_required' }, { status: 403 });

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  const paymentId = text((body as { paymentId?: unknown } | null)?.paymentId);
  if (!paymentId) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });

  const fetched = await piGetPayment(paymentId);
  if (!fetched.ok) return NextResponse.json({ error: 'pi_unavailable' }, { status: 502 });

  let payment = fetched.data;
  const orderId = piMetadataOrderId(payment);
  const order = orderId ? await prisma.order.findUnique({ where: { id: orderId } }) : null;
  if (!order || order.customerId !== user.id) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (payment.user_uid !== user.piUid) return NextResponse.json({ error: 'payment_mismatch' }, { status: 409 });
  if (order.paidAt) return NextResponse.json({ ok: true, paid: true, orderId });

  if (!payment.status.developer_approved) {
    const approved = await piApprovePayment(paymentId);
    if (!approved.ok) return NextResponse.json({ error: 'pi_unavailable' }, { status: 502 });
    payment = approved.data;
  }

  const txid = payment.transaction?.txid;
  if (txid && !payment.status.developer_completed) {
    const completed = await piCompletePayment(paymentId, txid);
    if (!completed.ok) return NextResponse.json({ error: 'pi_unavailable' }, { status: 502 });
    payment = completed.data;
  }

  if (payment.status.developer_completed && payment.status.transaction_verified && payment.transaction?.txid) {
    await markOrderPaid({ orderId: order.id, paymentId, txid: payment.transaction.txid });
    return NextResponse.json({ ok: true, paid: true, orderId });
  }

  return NextResponse.json({ ok: true, paid: false, orderId });
}
