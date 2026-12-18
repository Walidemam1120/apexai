import { Prisma, OrderStatus } from '@prisma/client';
import { prisma } from './db';
import type { CartLine } from './cart';
import { priceCart } from './pricing';
import { dec, round2 } from './money';
import { getCommissionRate } from './settings';
import { egpPerPi, isPiOnly, piAmountFor } from './pi-mode';

export type CreateOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; error: 'empty' | 'stock' | 'unavailable' | 'variant' };

/**
 * Creates one order for the customer, splitting it into one seller_order per seller.
 * - Every price is recomputed here from the database (retail vs wholesale rule).
 * - The commission rate is read from settings and snapshotted on each seller order.
 * - Stock is checked and decremented per product.
 */
export async function createOrder(input: {
  customerId: string;
  address: string;
  phone: string;
  lines: CartLine[];
}): Promise<CreateOrderResult> {
  const lines = input.lines.filter((line) => line.qty > 0);
  if (lines.length === 0) return { ok: false, error: 'empty' };

  const productIds = [...new Set(lines.map((line) => line.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, status: 'active', approval: 'approved' },
    include: { variants: true },
  });
  if (products.length !== productIds.length) return { ok: false, error: 'unavailable' };

  for (const line of lines) {
    const product = products.find((candidate) => candidate.id === line.productId);
    if (!product) return { ok: false, error: 'unavailable' };
    // A zero/negative retail price must never reach an order (it would price
    // the Pi amount at the minimum and give the product away).
    if (!Number.isFinite(Number(product.retailPrice)) || Number(product.retailPrice) <= 0) {
      return { ok: false, error: 'unavailable' };
    }
    const variantExists = product.variants.some(
      (variant) => variant.size === line.size && variant.color === line.color,
    );
    if (!variantExists) return { ok: false, error: 'variant' };
  }

  const priced = priceCart(
    products.map((product) => ({
      id: product.id,
      titleAr: product.titleAr,
      titleEn: product.titleEn,
      retailPrice: product.retailPrice,
      wholesalePrice: product.wholesalePrice,
      wholesaleMinQty: product.wholesaleMinQty,
      stock: product.stock,
    })),
    lines,
  );

  // Stock is tracked per product, not per variant.
  for (const group of priced.groups) {
    const product = products.find((candidate) => candidate.id === group.productId);
    if (!product) return { ok: false, error: 'unavailable' };
    if (group.totalQty > product.stock) return { ok: false, error: 'stock' };
  }

  const piOnly = isPiOnly();
  const piAmount = piOnly ? new Prisma.Decimal(piAmountFor(Number(priced.total)).toFixed(7)) : null;
  const piRate = piOnly ? new Prisma.Decimal(egpPerPi().toFixed(7)) : null;

  const commissionRate = await getCommissionRate();
  const bySeller = new Map<string, typeof priced.lines>();
  for (const line of priced.lines) {
    const product = products.find((candidate) => candidate.id === line.productId)!;
    const bucket = bySeller.get(product.sellerId) ?? [];
    bucket.push(line);
    bySeller.set(product.sellerId, bucket);
  }

  try {
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          customerId: input.customerId,
          address: input.address.trim(),
          phone: input.phone.trim(),
          total: priced.total,
          status: OrderStatus.pending,
          paymentMethod: piOnly ? 'pi' : 'cod',
          currency: 'EGP',
          piAmount,
          piRate,
        },
      });

      for (const [sellerId, sellerLines] of bySeller) {
        let subtotal = dec(0);
        for (const line of sellerLines) subtotal = subtotal.add(line.lineTotal);
        subtotal = round2(subtotal);
        const commissionAmount = round2(subtotal.mul(commissionRate).div(100));
        const sellerNet = round2(subtotal.sub(commissionAmount));

        await tx.sellerOrder.create({
          data: {
            orderId: created.id,
            sellerId,
            subtotal,
            commissionRate,
            commissionAmount,
            sellerNet,
            status: OrderStatus.pending,
            items: {
              create: sellerLines.map((line) => {
                const product = products.find((candidate) => candidate.id === line.productId)!;
                return {
                  productId: line.productId,
                  productTitle: product.titleAr,
                  size: line.size,
                  color: line.color,
                  qty: line.qty,
                  unitPrice: line.unitPrice,
                  priceType: line.priceType,
                  lineTotal: line.lineTotal,
                };
              }),
            },
          },
        });
      }

      for (const group of priced.groups) {
        await tx.product.update({
          where: { id: group.productId },
          data: { stock: { decrement: group.totalQty } },
        });
      }

      return created;
    });

    return { ok: true, orderId: order.id };
  } catch {
    return { ok: false, error: 'unavailable' };
  }
}

/** Cancelling before delivery voids the commission and zeroes the seller net. */
function cancelledAmounts() {
  return { commissionAmount: dec(0), sellerNet: dec(0) };
}

export async function setSellerOrderStatus(sellerOrderId: string, status: OrderStatus) {
  const sellerOrder = await prisma.sellerOrder.findUnique({
    where: { id: sellerOrderId },
    include: { items: true },
  });
  if (!sellerOrder) return { ok: false as const, error: 'not_found' as const };
  if (sellerOrder.status === OrderStatus.delivered && status !== OrderStatus.delivered) {
    return { ok: false as const, error: 'delivered_locked' as const };
  }
  if (sellerOrder.status === OrderStatus.cancelled) {
    return { ok: false as const, error: 'cancelled_locked' as const };
  }

  await prisma.$transaction(async (tx) => {
    await tx.sellerOrder.update({
      where: { id: sellerOrderId },
      data:
        status === OrderStatus.cancelled
          ? { status, ...cancelledAmounts() }
          : { status },
    });
    if (status === OrderStatus.cancelled) {
      // put the stock back
      for (const item of sellerOrder.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.qty } },
        });
      }
    }
  });

  return { ok: true as const };
}

/** Admin level status change: applies to every seller order inside the order. */
export async function setOrderStatus(orderId: string, status: OrderStatus) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { sellerOrders: { include: { items: true } } },
  });
  if (!order) return { ok: false as const, error: 'not_found' as const };

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { status } });
    for (const sellerOrder of order.sellerOrders) {
      if (sellerOrder.status === OrderStatus.delivered) continue;
      if (status === OrderStatus.cancelled) {
        if (sellerOrder.status !== OrderStatus.cancelled) {
          await tx.sellerOrder.update({
            where: { id: sellerOrder.id },
            data: { status, ...cancelledAmounts() },
          });
          for (const item of sellerOrder.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.qty } },
            });
          }
        }
      } else if (sellerOrder.status !== OrderStatus.cancelled) {
        await tx.sellerOrder.update({ where: { id: sellerOrder.id }, data: { status } });
      }
    }
  });

  return { ok: true as const };
}

/** Balance = sum of seller_net over delivered seller orders only. */
export async function sellerBalance(sellerId: string) {
  const delivered = await prisma.sellerOrder.aggregate({
    where: { sellerId, status: OrderStatus.delivered },
    _sum: { sellerNet: true },
    _count: true,
  });
  const open = await prisma.sellerOrder.aggregate({
    where: { sellerId, status: { in: [OrderStatus.pending, OrderStatus.confirmed] } },
    _sum: { sellerNet: true },
    _count: true,
  });
  return {
    balance: delivered._sum.sellerNet ?? new Prisma.Decimal(0),
    deliveredCount: delivered._count,
    pendingNet: open._sum.sellerNet ?? new Prisma.Decimal(0),
    openCount: open._count,
  };
}
