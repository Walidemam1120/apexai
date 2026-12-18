'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/password';
import { createSession, destroySession, homeForRole } from '@/lib/auth';
import { getI18n } from '@/lib/i18n';
import { isPiOnly } from '@/lib/pi-mode';

/** Emails minted for Pi identities (pi-{uid}@pi.invalid) are reserved. */
const RESERVED_PI_EMAIL = /^pi-.+@pi\.invalid$/;

export type AuthState = { error?: string };

function clean(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { t } = await getI18n();
  // Pi-only mode is Pi-authentication only, enforced server-side as well as
  // by hiding the forms: a direct action call must not create an account.
  if (isPiOnly()) return { error: t('invalid_login') };
  const name = clean(formData.get('name'));
  const email = clean(formData.get('email')).toLowerCase();
  const password = String(formData.get('password') ?? '');
  const role = clean(formData.get('role')) === 'seller' ? 'seller' : 'customer';
  const storeName = clean(formData.get('storeName'));

  if (!name || !email || !password || (role === 'seller' && !storeName)) {
    return { error: t('required_fields') };
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: t('required_fields') };
  if (RESERVED_PI_EMAIL.test(email)) return { error: t('email_taken') };
  if (password.length < 8) return { error: t('weak_password') };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: t('email_taken') };

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: hashPassword(password),
      role,
      sellerProfile:
        role === 'seller'
          ? { create: { storeName, status: 'pending' } }
          : undefined,
    },
  });

  await createSession(user.id);
  redirect(homeForRole(user.role));
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { t } = await getI18n();
  if (isPiOnly()) return { error: t('invalid_login') };
  const email = clean(formData.get('email')).toLowerCase();
  const password = String(formData.get('password') ?? '');
  const next = clean(formData.get('next'));

  if (!email || !password) return { error: t('required_fields') };
  if (RESERVED_PI_EMAIL.test(email)) return { error: t('invalid_login') };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: t('invalid_login') };
  }

  await createSession(user.id);
  redirect(next && next.startsWith('/') ? next : homeForRole(user.role));
}

export async function logout() {
  await destroySession();
  redirect('/');
}
