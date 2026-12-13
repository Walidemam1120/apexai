import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { piApprovePayment, piConfig, piGetPayment, piMetadataOrderId } from '@/lib/pi';

export const dynamic = 'force-dynamic';

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function sameAmount(a: number, b: string): boolean {
  return Number(a).toFixed(2) === Number(b).toFixed(2);
}

/**
 * Phase I of the Pi payment flow: the SDK handed us a paymentId, and the server
 * approves it with Pi so the Pioneer can sign the transaction. Nothing is
 * granted here; the order is only marked paid by the complete endpoint.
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
  const orderId = text((body as { orderId?: unknown } | null)?.orderId);
  const paymentId = text((body as { paymentId?: unknown } | null)?.paymentId);
  if (!orderId || !paymentId) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.customerId !== user.id) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (order.status === 'cancelled' || order.status === 'delivered') {
    return NextResponse.json({ error: 'order_closed' }, { status: 409 });
  }
  if (order.paidAt) return NextResponse.json({ ok: true, alreadyPaid: true });

  const fetched = await piGetPayment(paymentId);
  if (!fetched.ok) return NextResponse.json({ error: 'pi_unavailable' }, { status: 502 });
  const payment = fetched.data;

  if (piMetadataOrderId(payment) !== orderId) return NextResponse.json({ error: 'payment_mismatch' }, { status: 409 });
  if (payment.user_uid !== user.piUid) return NextResponse.json({ error: 'payment_mismatch' }, { status: 409 });
  if (payment.direction !== 'user_to_app') return NextResponse.json({ error: 'payment_mismatch' }, { status: 409 });
  if (!sameAmount(payment.amount, config.paymentAmount)) {
    return NextResponse.json({ error: 'amount_mismatch' }, { status: 409 });
  }
  if (payment.status.cancelled || payment.status.user_cancelled) {
    return NextResponse.json({ error: 'payment_cancelled' }, { status: 409 });
  }

  if (!payment.status.developer_approved) {
    const approved = await piApprovePayment(paymentId);
    if (!approved.ok) return NextResponse.json({ error: 'pi_unavailable' }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
