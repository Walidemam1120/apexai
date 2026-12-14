import { Prisma } from '@prisma/client';
import type { Lang } from './i18n';
import { formatPi, isPiOnly, piAmountFor } from './pi-mode';

export type Money = Prisma.Decimal;

export function dec(value: Prisma.Decimal.Value): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function round2(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function money(value: Prisma.Decimal.Value, lang: Lang): string {
  const n = Number(value);
  // Pi-only mode shows and charges Pi: the EGP price is the source of truth and
  // the single rate converts it, so nothing else in the app needs to change.
  if (isPiOnly()) return formatPi(piAmountFor(n));
  const text = n.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return lang === 'ar' ? `${text} ج.م` : `EGP ${text}`;
}

/**
 * A price the owner has not set yet is stored as 0. The storefront says
 * "price to be set" instead of printing a number nobody agreed to.
 */
export function isPricePending(value: Prisma.Decimal.Value): boolean {
  return Number(value) <= 0;
}

export function percent(value: Prisma.Decimal.Value): string {
  const n = Number(value);
  return `${Number.isInteger(n) ? n : n.toFixed(2)}%`;
}
