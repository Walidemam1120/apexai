import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { piConfig } from '@/lib/pi';
import {
  PI_OAUTH_STATE_COOKIE,
  PI_OAUTH_STATE_MAX_AGE,
  piOAuthAuthorizeUrl,
  piOAuthConfigured,
  safeNextPath,
} from '@/lib/pi-oauth';
import { APP_COOKIE_OPTIONS } from '@/lib/cookies';

export const dynamic = 'force-dynamic';

/**
 * Starts the Pi OAuth implicit flow: mint a random state, park it in a
 * short-lived httpOnly cookie, and send the browser to accounts.pinet.com.
 *
 * The redirect URI is not a parameter of this route. It comes from the server
 * config (src/lib/pi-oauth.ts), so ?redirect_uri=... in the request is ignored.
 */
export async function GET(request: Request) {
  if (!piConfig().enabled || !piOAuthConfigured()) {
    return NextResponse.redirect(new URL('/login?pi_oauth=unavailable', request.url), { status: 303 });
  }

  const state = randomBytes(24).toString('base64url');
  const next = safeNextPath(new URL(request.url).searchParams.get('next'));
  const payload = Buffer.from(JSON.stringify({ s: state, n: next }), 'utf8').toString('base64url');

  const store = await cookies();
  store.set(PI_OAUTH_STATE_COOKIE, payload, {
    ...APP_COOKIE_OPTIONS,
    httpOnly: true,
    path: '/',
    maxAge: PI_OAUTH_STATE_MAX_AGE,
  });

  return NextResponse.redirect(piOAuthAuthorizeUrl(state), { status: 303 });
}
