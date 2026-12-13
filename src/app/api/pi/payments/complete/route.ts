import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { markOrderPaid, piCompletePayment, piConfig, piGetPayment, piMetadataOrderId } from '@/lib/pi';

export const dynamic = 'force-dynamic';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Phase III of the Pi payment flow. The order is marked paid only when Pi
 * itself confirms the payment is complete and its blockchain transaction is
 * verified; a non-200 from Pi leaves the order untouched.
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
  const txid = text((body as { txid?: unknown } | null)?.txid);
  if (!paymentId || !txid) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });

  const fetched = await piGetPayment(paymentId);
  if (!fetched.ok) return NextResponse.json({ error: 'pi_unavailable' }, { status: 502 });

  let payment = fetched.data;
  const orderId = piMetadataOrderId(payment);
  if (!orderId) return NextResponse.json({ error: 'payment_mismatch' }, { status: 409 });

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.customerId !== user.id) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (payment.user_uid !== user.piUid) return NextResponse.json({ error: 'payment_mismatch' }, { status: 409 });
  if (order.paidAt) return NextResponse.json({ ok: true, alreadyPaid: true, orderId });

  if (!(payment.status.developer_completed && payment.status.transaction_verified)) {
    const completed = await piCompletePayment(paymentId, txid);
    if (!completed.ok) return NextResponse.json({ error: 'pi_unavailable' }, { status: 502 });
    payment = completed.data;
    if (!payment.status.developer_completed || !payment.status.transaction_verified) {
      return NextResponse.json({ error: 'not_verified' }, { status: 502 });
    }
  }

  await markOrderPaid({ orderId, paymentId, txid: payment.transaction?.txid ?? txid });
  return NextResponse.json({ ok: true, orderId });
}
