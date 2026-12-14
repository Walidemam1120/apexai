import { Prisma } from '@prisma/client';
import type { CartLine } from './cart';
import { dec, round2 } from './money';

export type PricingProduct = {
  id: string;
  titleAr: string;
  titleEn: string;
  retailPrice: Prisma.Decimal;
  wholesalePrice: Prisma.Decimal;
  wholesaleMinQty: number;
  stock: number;
};

export type PricedLine = CartLine & {
  unitPrice: Prisma.Decimal;
  priceType: 'retail' | 'wholesale';
  lineTotal: Prisma.Decimal;
};

export type ProductGroup = {
  productId: string;
  totalQty: number;
  wholesaleMinQty: number;
  wholesale: boolean;
  remainingToWholesale: number;
};

export type PricedCart = {
  lines: PricedLine[];
  groups: ProductGroup[];
  total: Prisma.Decimal;
};

/**
 * Wholesale rule (product level):
 * the total quantity of one product across all of its cart lines (sizes and colors)
 * reaching wholesaleMinQty puts every line of that product at the wholesale price.
 * Prices are always computed here on the server, never taken from the client.
 */
export function priceCart(products: PricingProduct[], lines: CartLine[]): PricedCart {
  const byId = new Map(products.map((product) => [product.id, product]));
  const totals = new Map<string, number>();
  for (const line of lines) {
    totals.set(line.productId, (totals.get(line.productId) ?? 0) + line.qty);
  }

  const groups: ProductGroup[] = [];
  for (const [productId, totalQty] of totals) {
    const product = byId.get(productId);
    if (!product) continue;
    // A wholesale price the owner has not set is 0; never let that turn a
    // quantity order into free stock - fall back to the retail price instead.
    const wholesale =
      product.wholesaleMinQty > 0 &&
      Number(product.wholesalePrice) > 0 &&
      totalQty >= product.wholesaleMinQty;
    groups.push({
      productId,
      totalQty,
      wholesaleMinQty: product.wholesaleMinQty,
      wholesale,
      remainingToWholesale: wholesale ? 0 : Math.max(product.wholesaleMinQty - totalQty, 0),
    });
  }
  const groupByProduct = new Map(groups.map((group) => [group.productId, group]));

  const priced: PricedLine[] = [];
  let total = dec(0);
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) continue;
    const group = groupByProduct.get(line.productId);
    const useWholesale = Boolean(group?.wholesale);
    const unitPrice = useWholesale ? product.wholesalePrice : product.retailPrice;
    const lineTotal = round2(unitPrice.mul(line.qty));
    total = total.add(lineTotal);
    priced.push({
      ...line,
      unitPrice,
      priceType: useWholesale ? 'wholesale' : 'retail',
      lineTotal,
    });
  }

  return { lines: priced, groups, total: round2(total) };
}
