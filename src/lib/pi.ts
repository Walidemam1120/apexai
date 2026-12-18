/**
 * Server-side Pi Network integration.
 *
 * Everything here runs on the server only. PI_API_KEY is read from the
 * environment, sent only to api.minepi.com as the `Key` authorization header,
 * and never returned, logged or passed to the browser.
 *
 * With PI_API_KEY unset every entry point reports `enabled: false` and the
 * Pi sign-in and Pi payment UI stay hidden; the rest of the app is unchanged.
 */

import { prisma } from './db';
import { isPiOnly, roleForPi } from './pi-mode';

const PI_API_BASE = 'https://api.minepi.com/v2';

export type PiConfig = {
  enabled: boolean;
  sandbox: boolean;
};

export type PiUserDTO = { uid: string; username?: string };

export type PiPaymentDTO = {
  identifier: string;
  user_uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown> | null;
  direction: string;
  network?: string;
  status: {
    developer_approved: boolean;
    transaction_verified: boolean;
    developer_completed: boolean;
    cancelled: boolean;
    user_cancelled: boolean;
  };
  transaction: null | { txid: string; verified: boolean };
};

export type PiResult<T> = { ok: true; data: T } | { ok: false; status: number };

function apiKey(): string {
  return (process.env.PI_API_KEY ?? '').trim();
}

export function piConfig(): PiConfig {
  return {
    enabled: apiKey().length > 0,
    sandbox: (process.env.PI_SANDBOX ?? '').trim().toLowerCase() === 'true',
  };
}

async function piRequest<T>(
  path: string,
  init: { method?: string; authorization: string; body?: unknown },
): Promise<PiResult<T>> {
  const headers: Record<string, string> = { Authorization: init.authorization };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${PI_API_BASE}${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
    });
  } catch {
    return { ok: false, status: 0 };
  }
  if (!response.ok) return { ok: false, status: response.status };
  try {
    return { ok: true, data: (await response.json()) as T };
  } catch {
    return { ok: false, status: response.status };
  }
}

/**
 * Verifies a Pi access token with GET /me. The response is the only trusted
 * source of a Pioneer's identity; the client-side user object is not.
 */
export async function piVerifyAccessToken(accessToken: string): Promise<PiUserDTO | null> {
  if (!apiKey() || !accessToken) return null;
  const result = await piRequest<{ uid?: unknown; username?: unknown }>('/me', {
    authorization: `Bearer ${accessToken}`,
  });
  if (!result.ok) return null;
  const uid = typeof result.data.uid === 'string' ? result.data.uid : '';
  if (!uid) return null;
  const username = typeof result.data.username === 'string' ? result.data.username : undefined;
  return { uid, username };
}

export function piGetPayment(paymentId: string): Promise<PiResult<PiPaymentDTO>> {
  return piRequest<PiPaymentDTO>(`/payments/${encodeURIComponent(paymentId)}`, {
    authorization: `Key ${apiKey()}`,
  });
}

export function piApprovePayment(paymentId: string): Promise<PiResult<PiPaymentDTO>> {
  return piRequest<PiPaymentDTO>(`/payments/${encodeURIComponent(paymentId)}/approve`, {
    method: 'POST',
    authorization: `Key ${apiKey()}`,
  });
}

export function piCompletePayment(paymentId: string, txid: string): Promise<PiResult<PiPaymentDTO>> {
  return piRequest<PiPaymentDTO>(`/payments/${encodeURIComponent(paymentId)}/complete`, {
    method: 'POST',
    authorization: `Key ${apiKey()}`,
    body: { txid },
  });
}

export function piMetadataOrderId(payment: PiPaymentDTO): string {
  const metadata = payment.metadata;
  if (!metadata || typeof metadata !== 'object') return '';
  const value = (metadata as Record<string, unknown>).orderId;
  return typeof value === 'string' ? value : '';
}

/**
 * Finds or creates the local user for a verified Pi identity, so a Pioneer can
 * sign in without an email or a password. The stored password hash is not a
 * valid scrypt hash, so email/password login can never match this account.
 */
export async function piUpsertUser(piUser: PiUserDTO) {
  const piOnly = isPiOnly();
  const role = piOnly ? roleForPi(piUser.uid, piUser.username) : null;
  const email = `pi-${piUser.uid}@pi.invalid`;
  const name = piUser.username?.trim() || `Pi ${piUser.uid.slice(0, 8)}`;

  const existing = await prisma.user.findUnique({ where: { piUid: piUser.uid } });
  let user;
  if (existing) {
    // In Pi-only mode the uid allowlists are authoritative on every sign-in, so
    // adding or removing a uid there changes that account's role. In the Testnet
    // app an existing role is never touched.
    user =
      (role && existing.role !== role) || existing.passwordHash !== 'pi$no-password'
        ? await prisma.user.update({
            where: { id: existing.id },
            // A Pi-linked account must never be reachable by email/password.
            data: { passwordHash: 'pi$no-password', ...(role ? { role } : {}) },
          })
        : existing;
  } else {
    const byEmail = await prisma.user.findUnique({ where: { email } });
    user = byEmail
      ? await prisma.user.update({
          where: { id: byEmail.id },
          data: { piUid: piUser.uid, passwordHash: 'pi$no-password', ...(role ? { role } : {}) },
        })
      : await prisma.user.create({
          data: { name, email, passwordHash: 'pi$no-password', piUid: piUser.uid, ...(role ? { role } : {}) },
        });
  }

  if (role === 'seller') await ensureSellerProfile(user.id, name);
  return user;
}

/** Allowlisted sellers get an approved store on their first Pi sign-in. */
async function ensureSellerProfile(userId: string, storeName: string) {
  const profile = await prisma.sellerProfile.findUnique({ where: { userId } });
  if (profile) {
    if (profile.status === 'approved') return profile;
    return prisma.sellerProfile.update({ where: { userId }, data: { status: 'approved' } });
  }
  return prisma.sellerProfile.create({ data: { userId, storeName, status: 'approved' } });
}

export type PiPaymentValidation =
  | { ok: true; orderId: string; expectedAmount: number }
  | { ok: false; code: string; status: number; step: string; orderId: string; alreadyPaid?: boolean };

function sameAmount(a: number, b: number): boolean {
  return Number.isFinite(a) && Number.isFinite(b) && a.toFixed(7) === b.toFixed(7);
}

/**
 * The one fail-closed check every payment endpoint runs before approving,
 * completing or marking anything paid. Every field must be present and match:
 * metadata order, ownership, Pi uid, direction, and the amount snapshotted on
 * the order at creation. There is deliberately no fallback amount: an order
 * without a valid piAmount snapshot can never be paid.
 */
export async function validatePiPayment(input: {
  payment: PiPaymentDTO;
  user: { id: string; piUid: string | null };
  /** When the client named an order, metadata must agree with it. */
  expectedOrderId?: string;
}): Promise<PiPaymentValidation> {
  const { payment, user } = input;
  const reject = (code: string, status: number, step: string, orderId = ''): PiPaymentValidation => ({
    ok: false,
    code,
    status,
    step,
    orderId,
  });

  const orderId = piMetadataOrderId(payment);
  if (!orderId) return reject('payment_mismatch', 409, 'metadata');
  if (input.expectedOrderId && input.expectedOrderId !== orderId) {
    return reject('payment_mismatch', 409, 'metadata', orderId);
  }
  if (!user.piUid || !payment.user_uid || payment.user_uid !== user.piUid) {
    return reject('payment_mismatch', 409, 'user_uid', orderId);
  }
  if (payment.direction !== 'user_to_app') {
    return reject('payment_mismatch', 409, 'direction', orderId);
  }
  if (payment.status?.cancelled || payment.status?.user_cancelled) {
    return reject('payment_cancelled', 409, 'status', orderId);
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.customerId !== user.id) return reject('not_found', 404, 'order', orderId);
  if (order.status === 'cancelled' || order.status === 'delivered') {
    return reject('order_closed', 409, 'order_status', orderId);
  }
  if (order.paidAt) {
    return {
      ok: false,
      code: 'already_paid',
      status: 409,
      step: 'paid_at',
      orderId,
      alreadyPaid: order.piPaymentId === payment.identifier,
    };
  }
  if (order.piPaymentId && order.piPaymentId !== payment.identifier) {
    return reject('payment_reserved', 409, 'reservation', orderId);
  }

  const expectedAmount = order.piAmount ? Number(order.piAmount) : NaN;
  if (!Number.isFinite(expectedAmount) || expectedAmount <= 0) {
    return reject('amount_missing', 409, 'amount_snapshot', orderId);
  }
  if (typeof payment.amount !== 'number' || payment.amount <= 0 || !sameAmount(payment.amount, expectedAmount)) {
    return reject('amount_mismatch', 409, 'amount', orderId);
  }

  return { ok: true, orderId, expectedAmount };
}

/** True once the payment actually executed on-chain (funds already moved). */
export function piPaymentExecuted(payment: PiPaymentDTO): boolean {
  return Boolean(payment.transaction?.txid) || Boolean(payment.status?.developer_completed);
}

/**
 * Atomically claims this paymentId for the order before approving/completing,
 * so two concurrent payments for one order cannot both proceed. The unique
 * piPaymentId column also stops one payment being claimed by two orders.
 */
export async function reserveOrderPayment(orderId: string, paymentId: string): Promise<boolean> {
  try {
    const result = await prisma.order.updateMany({
      where: {
        id: orderId,
        paidAt: null,
        status: { notIn: ['cancelled', 'delivered'] },
        OR: [{ piPaymentId: null }, { piPaymentId: paymentId }],
      },
      data: { piPaymentId: paymentId },
    });
    return result.count === 1;
  } catch {
    return false; // unique-constraint race: another order claimed this payment
  }
}

/**
 * Records the payment on the order, atomically and only while still unpaid.
 * Called only after Pi confirmed completion. Returns ok=false when the update
 * did not land (already paid by another payment, cancelled meanwhile, ...),
 * so callers must surface an error instead of reporting success.
 */
export async function markOrderPaid(input: {
  orderId: string;
  paymentId: string;
  txid: string;
}): Promise<{ ok: boolean; alreadyPaid: boolean }> {
  const result = await prisma.order.updateMany({
    where: {
      id: input.orderId,
      paidAt: null,
      status: { notIn: ['cancelled', 'delivered'] },
      OR: [{ piPaymentId: null }, { piPaymentId: input.paymentId }],
    },
    data: {
      paymentMethod: 'pi',
      paidAt: new Date(),
      piPaymentId: input.paymentId,
      piTxid: input.txid,
    },
  });
  if (result.count === 1) return { ok: true, alreadyPaid: false };
  const order = await prisma.order.findUnique({ where: { id: input.orderId } });
  if (order?.paidAt && order.piPaymentId === input.paymentId) {
    return { ok: true, alreadyPaid: true };
  }
  return { ok: false, alreadyPaid: false };
}
