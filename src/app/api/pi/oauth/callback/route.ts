import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSession, homeForRole } from '@/lib/auth';
import { piConfig, piUpsertUser, piVerifyAccessToken } from '@/lib/pi';
import { PI_OAUTH_STATE_COOKIE, piOAuthConfigured, safeNextPath, sameOAuthState } from '@/lib/pi-oauth';

export const dynamic = 'force-dynamic';

type StateCookie = { s?: unknown; n?: unknown };

function readStateCookie(raw: string | undefined): { state: string; next: string } {
  if (!raw) return { state: '', next: '' };
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as StateCookie;
    return {
      state: typeof parsed.s === 'string' ? parsed.s : '',
      next: safeNextPath(typeof parsed.n === 'string' ? parsed.n : ''),
    };
  } catch {
    return { state: '', next: '' };
  }
}

/**
 * Finishes the Pi OAuth implicit flow.
 *
 * The access token arrives in the URL fragment, so only the browser can read
 * it; the callback page posts it here. Nothing in that request is trusted:
 * the state must match the httpOnly cookie this server set before the redirect,
 * and the token is then verified against GET https://api.minepi.com/v2/me with
 * the app's API key. Only a verified uid reaches piUpsertUser(), and the
 * session is the same one /api/pi/auth creates.
 */
export async function POST(request: Request) {
  if (!piConfig().enabled || !piOAuthConfigured()) {
    return NextResponse.json({ error: 'pi_disabled' }, { status: 503 });
  }

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  const rawToken = (body as { accessToken?: unknown } | null)?.accessToken;
  const rawState = (body as { state?: unknown } | null)?.state;
  const accessToken = typeof rawToken === 'string' ? rawToken.trim() : '';
  const state = typeof rawState === 'string' ? rawState.trim() : '';
  if (!accessToken || accessToken.length > 4096 || !state || state.length > 256) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const store = await cookies();
  const cookie = readStateCookie(store.get(PI_OAUTH_STATE_COOKIE)?.value);
  // Single use: the state is cleared whatever the outcome.
  store.delete(PI_OAUTH_STATE_COOKIE);

  if (!cookie.state || !sameOAuthState(cookie.state, state)) {
    return NextResponse.json({ error: 'invalid_state' }, { status: 400 });
  }

  const piUser = await piVerifyAccessToken(accessToken);
  if (!piUser) {
    return NextResponse.json({ error: 'invalid_token' }, { status: 401 });
  }

  const user = await piUpsertUser(piUser);
  await createSession(user.id);
  return NextResponse.json({ ok: true, redirect: cookie.next || homeForRole(user.role) });
}
