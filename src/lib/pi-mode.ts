/**
 * Pi-only storefront mode, for the Mainnet app that has to meet Pi's listing
 * requirements (Pi authentication only, Pi transactions only, no fiat).
 *
 * Off by default: with PI_ONLY_MODE unset the app behaves exactly as the
 * Testnet deployment does - email/password accounts, cash on delivery in EGP,
 * and the small Testnet payment on the order page.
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

export function isCheckoutHeld(): boolean {
  return (process.env[CHECKOUT_HOLD_ENV] ?? '').trim().toLowerCase() === 'true';
}

export function isPiOnly(): boolean {
  return (process.env.PI_ONLY_MODE ?? '').trim().toLowerCase() === 'true';
}

/**
 * How many EGP one Pi is worth. This is the one number the owner sets and
 * reviews weekly; it is read from PI_RATE_EGP_PER_PI. The default below is his
 * approved starting rate (1 Pi = 3.40 EGP, from Pi ~ $0.0635 and USD/EGP 54.01
 * on 13 Dec 2026, rounded conservatively). Every displayed and charged Pi amount
 * derives from it, and the rate used on an order is snapshotted on that order.
 */
export const PI_RATE_ENV = 'PI_RATE_EGP_PER_PI';
const PLACEHOLDER_RATE = 3.4;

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
