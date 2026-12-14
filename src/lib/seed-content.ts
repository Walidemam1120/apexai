import type { Lang } from './i18n';
import { catalogueDescriptionsByImage } from '../../prisma/catalogue.mjs';

/**
 * English copy for the seeded demo catalogue.
 *
 * The seed rows store one Arabic description and one Arabic store name, so the
 * English storefront used to print Arabic sentences under an English product
 * name. This map holds the English reading of exactly the seeded items, keyed
 * by the seed image file name and by the seeded store name. Nothing here
 * describes a product that is not in the seed, and nothing adds a claim the
 * Arabic does not make.
 *
 * Anything missing falls back to the stored Arabic, so a product a seller
 * creates later still renders its own text.
 *
 * Why a map and not a database column: the preview branch and production share
 * one database, so description_en / store_name_en would mean migrating the live
 * store's schema. That is the owner's decision, not a side effect of a copy fix.
 */

const descriptionsByImage: Record<string, string> = {
  // The shop's own stock, read straight from prisma/catalogue.mjs so the English
  // reading of a product can never drift from the Arabic one.
  ...(catalogueDescriptionsByImage as Record<string, string>),
  'shirt-white.jpg':
    'Oversized 100% cotton t-shirt with a crew neck, 180 gsm fabric that is not see-through. Made for everyday wear.',
  'shirt-navy.jpg': 'Navy piqué polo with a short button placket and a structured collar, in a relaxed fit.',
  'shirt-stripe.jpg': 'Striped t-shirt with blue and white horizontal stripes, in a light cotton for summer.',
  'hoodie-gray.jpg': 'Oversized hoodie in heavy melton fabric with a kangaroo pocket and a lined hood.',
  'hoodie-black.jpg': 'Black sweatshirt with a straight cut and a brushed inner fabric, made for winter.',
  'pants-khaki.jpg': 'Cargo trousers with side pockets and a wide cut, in a hard-wearing fabric.',
  'pants-black.jpg': 'Wide black trousers in a light stretch fabric, for work and going out.',
  'abaya-black.jpg': 'Long black jacket in heavy fabric with an inner lining, oversized cut.',
  'abaya-sand.jpg': 'Light beige jacket with wide sleeves, made for spring.',
  'shoe-white.jpg': 'White sneakers with a light, flexible sole, for everyday wear.',
  'cap-sage.jpg': 'Cotton cap in sage with an adjustable back closure.',
  'bag-tan.jpg':
    'Brown crossbody bag in synthetic leather, with an adjustable shoulder strap and an inner pocket.',
};

const storeNames: Record<string, string> = {
  'بيت الأناقة': 'Bayt Al-Anaqa',
  'أزياء النيل': 'Nile Fashions',
  'متجر الحرير': 'Al-Harir Store',
};

function seedFileName(imageUrl?: string | null) {
  if (!imageUrl) return '';
  return imageUrl.split('/').pop()?.split('?')[0] ?? '';
}

/** English description for a seeded product, or the stored text when we have none. */
export function localizeDescription(lang: Lang, description: string, imageUrl?: string | null) {
  if (lang !== 'en') return description;
  return descriptionsByImage[seedFileName(imageUrl)] ?? description;
}

/** English store name for a seeded seller, or the stored name when we have none. */
export function localizeStoreName(lang: Lang, storeName?: string | null) {
  if (!storeName) return '';
  if (lang !== 'en') return storeName;
  return storeNames[storeName] ?? storeName;
}
