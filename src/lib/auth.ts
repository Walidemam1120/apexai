import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { randomBytes } from 'node:crypto';
import { prisma } from './db';
import { APP_COOKIE_OPTIONS } from './cookies';
import type { Role } from '@prisma/client';

export const SESSION_COOKIE = 'apexai_session';
const SESSION_DAYS = 30;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  piUid: string | null;
  role: Role;
  sellerProfile: {
    id: string;
    storeName: string;
    status: 'pending' | 'approved' | 'rejected';
    marketplace: boolean;
  } | null;
};

export async function createSession(userId: string) {
  const id = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { id, userId, expiresAt } });
  const store = await cookies();
  store.set(SESSION_COOKIE, id, {
    ...APP_COOKIE_OPTIONS,
    httpOnly: true,
    path: '/',
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { id: token } });
    store.delete(SESSION_COOKIE);
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { id: token },
    include: { user: { include: { sellerProfile: true } } },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.deleteMany({ where: { id: token } });
    return null;
  }
  const { user } = session;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    piUid: user.piUid,
    role: user.role,
    sellerProfile: user.sellerProfile
      ? {
          id: user.sellerProfile.id,
          storeName: user.sellerProfile.storeName,
          status: user.sellerProfile.status,
          marketplace: user.sellerProfile.marketplace,
        }
      : null,
  };
}

export async function requireUser(nextPath = '/'): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export async function requireRole(role: Role, nextPath = '/'): Promise<SessionUser> {
  const user = await requireUser(nextPath);
  if (user.role !== role) redirect(homeForRole(user.role));
  return user;
}

export async function requireApprovedSeller(nextPath = '/seller'): Promise<SessionUser> {
  const user = await requireUser(nextPath);
  if (user.role !== 'seller' || user.sellerProfile?.status !== 'approved') redirect('/seller');
  return user;
}

export function homeForRole(role: Role): string {
  if (role === 'admin') return '/admin';
  if (role === 'seller') return '/seller';
  return '/';
}
