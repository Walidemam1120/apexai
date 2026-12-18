/**
 * Pi-only storefront mode, for the Mainnet app that has to meet Pi's listing
 * requirements (Pi authentication only, Pi transactions only, no fiat).
 *
 * This branch is the Pi-only (Mainnet) deployment, so PI_ONLY_MODE defaults
 * to true here. The linked Testnet deployment stays separate with
 * PI_ONLY_MODE=false; do not merge branches or unify deployments.
 *
 * With PI_ONLY_MODE=true:
 * - only Pi sign-in exists (no email/password login, no register form),
 * - seller and admin roles come from Pi uid allowlists instead of an email,
 * - every price is shown and charged in Pi, converted from the EGP price with
 *   the single rate below,
 * - the checkout has no cash on delivery.
 */

/**
 * Demo-price hold. While it is on, the shop is fully browsable and Pi sign-in
 * works exactly as before, but no order can be placed and every page says why.
 *
 * It exists because the prices in this build are demo numbers: at 5 Pi a hoodie,
 * a real customer paying the market value of Pi would cost the shop about 90% of
 * the garment. The hold is the difference between a demo storefront and a live
 * checkout that can take that order.
 */
export const CHECKOUT_HOLD_ENV = 'CHECKOUT_HOLD';

export function isPiOnly(): boolean {
  const raw = (process.env.PI_ONLY_MODE ?? '').trim().toLowerCase();
  if (raw === 'false') return false;
  if (raw === 'true') return true;
  return true; // this branch ships the Pi-only storefront
}

/**
 * Fail closed: Pi checkout opens only when the owner has explicitly set
 * CHECKOUT_HOLD=false AND explicitly configured PI_RATE_EGP_PER_PI. An unset
 * or invalid rate, or an unset hold flag, keeps orders paused so demo prices
 * can never be sold by accident after a deploy.
 */
export function isCheckoutHeld(): boolean {
  const hold = (process.env[CHECKOUT_HOLD_ENV] ?? '').trim().toLowerCase();
  if (hold === 'true') return true;
  // The linked Testnet deployment (PI_ONLY_MODE=false) keeps its existing
  // checkout behaviour; the fail-closed rule below is Mainnet/Pi-only only.
  if (!isPiOnly()) return false;
  if (hold !== 'false') return true;
  return isPlaceholderRate();
}

/**
 * How many EGP one Pi is worth. This is the one number the owner sets and
 * reviews; it is read from PI_RATE_EGP_PER_PI. There is no approved selling
 * rate in code: the fallback below (162.66 EGP/Pi) only reproduces the demo
 * catalogue's whole-Pi display numbers while checkout is held. It must not be
 * treated as an approved Mainnet selling rate. Every displayed and charged Pi
 * amount derives from the configured rate, and the rate used on an order is
 * snapshotted on that order.
 */
export const PI_RATE_ENV = 'PI_RATE_EGP_PER_PI';
const PLACEHOLDER_RATE = 162.66;

export function egpPerPi(): number {
  const raw = Number((process.env[PI_RATE_ENV] ?? '').trim());
  if (!Number.isFinite(raw) || raw <= 0) return PLACEHOLDER_RATE;
  return raw;
}

export function isPlaceholderRate(): boolean {
  const raw = Number((process.env[PI_RATE_ENV] ?? '').trim());
  return !(Number.isFinite(raw) && raw > 0);
}

/**
 * EGP -> Pi. Prices are shown and charged in whole Pi, so the number a customer
 * reads is exactly the number the wallet asks for: 750 EGP at 162.66 EGP/Pi
 * shows and charges 5 Pi, never 4.6112.
 *
 * Whole numbers also let the shop hold one truthful EGP price per product and
 * still read as round Pi on the Pi-only storefront: 750 EGP is 4.61 Pi, which
 * rounds to 5, and the Testnet app keeps showing the owner's real 750 EGP.
 */
export const PI_DECIMALS = 0;
const PI_STEP = 10 ** PI_DECIMALS;

export function piAmountFor(egp: number | string): number {
  const value = Math.round((Number(egp) / egpPerPi()) * PI_STEP) / PI_STEP;
  // Pi needs a positive amount; nothing in this catalogue comes close, but a
  // free-looking order must never turn into a zero payment.
  return Math.max(value, 1 / PI_STEP);
}

export function formatPi(amount: number | string): string {
  const text = Number(amount)
    .toFixed(PI_DECIMALS)
    .replace(/\.0+$/, '')
    .replace(/(\.\d*?)0+$/, '$1');
  return `${text} π`;
}

function uidList(name: string): string[] {
  return (process.env[name] ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

export const PI_ADMIN_UIDS_ENV = 'PI_ADMIN_UIDS';
export const PI_ADMIN_USERNAMES_ENV = 'PI_ADMIN_USERNAMES';
export const PI_SELLER_UIDS_ENV = 'PI_SELLER_UIDS';

export function piAdminUids(): string[] {
  return uidList(PI_ADMIN_UIDS_ENV);
}

/**
 * Pi usernames that are admins, compared exactly after trimming and folding
 * case. Pi usernames are not case-sensitive, so folding avoids a false
 * negative; there is no prefix, wildcard or substring matching anywhere.
 */
export function piAdminUsernames(): string[] {
  return uidList(PI_ADMIN_USERNAMES_ENV).map((name) => name.toLowerCase());
}

export function piSellerUids(): string[] {
  return uidList(PI_SELLER_UIDS_ENV);
}

/** The role a Pi identity gets on sign-in. The allowlists are authoritative. */
export function roleForPi(uid: string, username?: string | null): 'admin' | 'seller' | 'customer' {
  if (piAdminUids().includes(uid)) return 'admin';
  const name = (username ?? '').trim().toLowerCase();
  if (name.length > 0 && piAdminUsernames().includes(name)) return 'admin';
  if (piSellerUids().includes(uid)) return 'seller';
  return 'customer';
}

/** Kept for callers that only hold a uid. */
export function roleForPiUid(uid: string): 'admin' | 'seller' | 'customer' {
  return roleForPi(uid, null);
}
