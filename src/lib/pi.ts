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
const DEFAULT_PAYMENT_AMOUNT = '0.01';

export type PiConfig = {
  enabled: boolean;
  sandbox: boolean;
  /** Pi amount charged by the Testnet payment button. Prices stay in EGP. */
  paymentAmount: string;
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

function normalizeAmount(raw: string | undefined): string {
  const value = Number((raw ?? '').trim());
  if (!Number.isFinite(value) || value <= 0 || value > 100000) return DEFAULT_PAYMENT_AMOUNT;
  return String(value);
}

function apiKey(): string {
  return (process.env.PI_API_KEY ?? '').trim();
}

export function piConfig(): PiConfig {
  return {
    enabled: apiKey().length > 0,
    sandbox: (process.env.PI_SANDBOX ?? '').trim().toLowerCase() === 'true',
    paymentAmount: normalizeAmount(process.env.PI_PAYMENT_AMOUNT),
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
      role && existing.role !== role
        ? await prisma.user.update({ where: { id: existing.id }, data: { role } })
        : existing;
  } else {
    const byEmail = await prisma.user.findUnique({ where: { email } });
    user = byEmail
      ? await prisma.user.update({
          where: { id: byEmail.id },
          data: { piUid: piUser.uid, ...(role ? { role } : {}) },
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

/** Records the payment on the order. Called only after Pi confirmed completion. */
export async function markOrderPaid(input: { orderId: string; paymentId: string; txid: string }) {
  const order = await prisma.order.findUnique({ where: { id: input.orderId } });
  if (!order) return null;
  if (order.paidAt) return order;
  return prisma.order.update({
    where: { id: order.id },
    data: {
      paymentMethod: 'pi',
      paidAt: new Date(),
      piPaymentId: input.paymentId,
      piTxid: input.txid,
    },
  });
}
