/**
 * Pi Sign-in over the OAuth implicit flow (accounts.pinet.com).
 *
 * This is the plain-browser counterpart of the Pi SDK button: the browser is
 * sent to https://accounts.pinet.com/oauth/authorize and comes back to our
 * callback page with the bearer token in the URL fragment. There is no client
 * secret in this flow and none is stored anywhere.
 *
 * The redirect URI is fixed here on the server. It is never read from the
 * request, so a crafted link cannot point the sign-in at another site: the
 * only value the authorization server ever sees is the one below (or the
 * deployment's own override, which must still be a clean https URL).
 */

import { timingSafeEqual } from 'node:crypto';

export const PI_OAUTH_CLIENT_ID_ENV = 'PI_OAUTH_CLIENT_ID';
export const PI_OAUTH_REDIRECT_URI_ENV = 'PI_OAUTH_REDIRECT_URI';

/** The OAuth client id from the Pi Developer Portal. Public: implicit flow has no secret. */
const DEFAULT_CLIENT_ID = 'kINB6IqXf2zBALvvF9HBXIglrIWXhn9LB0G_r_vgJlic';

/**
 * The one registered redirect URI. It has to match a line in the portal's
 * "Redirect URIs" box exactly, and its host has to be a verified app domain.
 */
const DEFAULT_REDIRECT_URI = 'https://apexai-git-pi-only-mainnet-walid-emam.vercel.app/auth/pi/callback';

const AUTHORIZE_ENDPOINT = 'https://accounts.pinet.com/oauth/authorize';

/** Cookie that carries the CSRF state (and the post-login path) across the redirect. */
export const PI_OAUTH_STATE_COOKIE = 'apexai_pi_oauth_state';
export const PI_OAUTH_STATE_MAX_AGE = 10 * 60;

export function piOAuthClientId(): string {
  const raw = (process.env[PI_OAUTH_CLIENT_ID_ENV] ?? '').trim();
  return raw || DEFAULT_CLIENT_ID;
}

/**
 * The redirect URI, or '' when the configured value is not a clean absolute
 * https URL (loopback http is allowed for local development). An empty value
 * disables the OAuth button instead of sending anyone somewhere unexpected.
 */
export function piOAuthRedirectUri(): string {
  const raw = (process.env[PI_OAUTH_REDIRECT_URI_ENV] ?? '').trim() || DEFAULT_REDIRECT_URI;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return '';
  }
  if (parsed.hash || parsed.search) return '';
  const loopback =
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname === '[::1]';
  if (parsed.protocol !== 'https:' && !(loopback && parsed.protocol === 'http:')) return '';
  return raw;
}

export function piOAuthConfigured(): boolean {
  return piOAuthClientId().length > 0 && piOAuthRedirectUri().length > 0;
}

/** Builds the authorization URL. response_type=token is the implicit flow. */
export function piOAuthAuthorizeUrl(state: string): string {
  const url = new URL(AUTHORIZE_ENDPOINT);
  url.searchParams.set('response_type', 'token');
  url.searchParams.set('client_id', piOAuthClientId());
  url.searchParams.set('redirect_uri', piOAuthRedirectUri());
  url.searchParams.set('scope', 'username');
  url.searchParams.set('state', state);
  return url.toString();
}

/**
 * Only a path inside this app is an acceptable post-login destination.
 * Anything else (a full URL, a protocol-relative "//host", a backslash trick)
 * falls back to the role's home page.
 */
export function safeNextPath(next: string | null | undefined): string {
  const value = (next ?? '').trim();
  if (!value.startsWith('/')) return '';
  if (value.startsWith('//') || value.startsWith('/\\')) return '';
  if (value.includes('\n') || value.includes('\r')) return '';
  return value;
}

/**
 * Constant-time comparison of the state we minted with the state Pi echoed
 * back. Different lengths or an empty value never match.
 */
export function sameOAuthState(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length === 0 || left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
