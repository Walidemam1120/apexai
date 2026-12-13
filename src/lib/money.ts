import { Prisma } from '@prisma/client';
import type { Lang } from './i18n';

export type Money = Prisma.Decimal;

export function dec(value: Prisma.Decimal.Value): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function round2(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function money(value: Prisma.Decimal.Value, lang: Lang): string {
  const n = Number(value);
  const text = n.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return lang === 'ar' ? `${text} ج.م` : `EGP ${text}`;
}

export function percent(value: Prisma.Decimal.Value): string {
  const n = Number(value);
  return `${Number.isInteger(n) ? n : n.toFixed(2)}%`;
}
