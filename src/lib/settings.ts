import { prisma } from './db';
import { dec } from './money';
import { Prisma } from '@prisma/client';

export const COMMISSION_KEY = 'commission_rate';
export const DEFAULT_COMMISSION_RATE = '7';

export async function getCommissionRate(): Promise<Prisma.Decimal> {
  const row = await prisma.setting.findUnique({ where: { key: COMMISSION_KEY } });
  const raw = row?.value ?? DEFAULT_COMMISSION_RATE;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 100) return dec(DEFAULT_COMMISSION_RATE);
  return dec(value);
}

export async function setCommissionRate(rate: string): Promise<{ ok: boolean; error?: string }> {
  const value = Number(rate);
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    return { ok: false, error: 'invalid' };
  }
  await prisma.setting.upsert({
    where: { key: COMMISSION_KEY },
    create: { key: COMMISSION_KEY, value: String(value) },
    update: { value: String(value) },
  });
  return { ok: true };
}
