import { redirect } from 'next/navigation';
import { prisma } from './db';
import { requireUser } from './auth';
import { egpPerPi } from './pi-mode';

/** The 27 governorates, as the merchant picks one on registration. */
export const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الشرقية',
  'الدقهلية',
  'الغربية',
  'المنوفية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'شمال سيناء',
  'جنوب سيناء',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
];

export type MerchantStore = {
  id: string;
  storeName: string;
  description: string | null;
  contactPhone: string | null;
  governorate: string | null;
};

/** The marketplace profile of a signed-in user, or null when they are not a merchant. */
export async function merchantStoreFor(userId: string): Promise<MerchantStore | null> {
  const profile = await prisma.sellerProfile.findUnique({ where: { userId } });
  if (!profile || !profile.marketplace) return null;
  return {
    id: profile.id,
    storeName: profile.storeName,
    description: profile.description,
    contactPhone: profile.contactPhone,
    governorate: profile.governorate,
  };
}

/** Every merchant page needs a registered store; otherwise the form comes first. */
export async function requireMerchant(nextPath = '/merchant') {
  const user = await requireUser(nextPath);
  const store = await merchantStoreFor(user.id);
  if (!store) redirect('/merchant/register');
  return { user, store };
}

/**
 * The merchant types a whole Pi price. The rest of the app keeps one EGP price
 * per product and converts with the single Pi rate, so the same number the
 * merchant typed is the number the customer reads.
 */
export function piPriceToEgp(pi: number): number {
  return Math.round(pi * egpPerPi() * 100) / 100;
}

/** Normalises an Egyptian mobile number, or returns '' when it is not one. */
export function normalizeEgyptPhone(raw: string): string {
  const digits = raw.replace(/[\s\-()]/g, '');
  if (!/^(?:\+?20|0)?1[0125]\d{8}$/.test(digits)) return '';
  return digits;
}
