import { NextResponse } from 'next/server';
import { createSession, homeForRole } from '@/lib/auth';
import { piConfig, piUpsertUser, piVerifyAccessToken } from '@/lib/pi';

export const dynamic = 'force-dynamic';

/**
 * Pi sign-in: the browser sends the access token from Pi.authenticate().
 * The token is verified against GET https://api.minepi.com/v2/me with the
 * app's API key before any session is created. The client-side Pi user object
 * is never trusted.
 */
export async function POST(request: Request) {
  if (!piConfig().enabled) {
    return NextResponse.json({ error: 'pi_disabled' }, { status: 503 });
  }

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  const raw = (body as { accessToken?: unknown } | null)?.accessToken;
  const accessToken = typeof raw === 'string' ? raw.trim() : '';
  if (!accessToken || accessToken.length > 4096) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 400 });
  }

  const piUser = await piVerifyAccessToken(accessToken);
  if (!piUser) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 401 });
  }

  const user = await piUpsertUser(piUser);
  await createSession(user.id);
  return NextResponse.json({ ok: true, redirect: homeForRole(user.role) });
}
