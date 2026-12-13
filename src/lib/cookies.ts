/**
 * Cookie options shared by the session, cart and language cookies.
 *
 * A Pi app is opened inside a cross-origin iframe on <app>.pinet.com (the PiNet
 * wrapper page embeds the deployed app URL), so the browser treats every request
 * the app makes as third-party. With SameSite=Lax those cookies are not sent in
 * that context: adding a product to the cart showed the confirmation and then
 * the cart page came back empty, and the sign-in cookie did not stick either.
 * Unpartitioned third-party cookies are blocked too.
 *
 * SameSite=None + Secure + Partitioned is the combination that survives the
 * embedding: the cookie is stored in the top-level site's partition (pinet.com
 * inside Pi Browser, the app's own site when it is opened directly) and sent
 * back on the app's requests.
 */
export const APP_COOKIE_OPTIONS = {
  sameSite: 'none',
  secure: true,
  partitioned: true,
} as const;
