import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { seedDatabase } from '../../../../prisma/seed.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * One-off demo seeding from a browser, for hosts with no terminal.
 * Requires SEED_TOKEN in the environment and refuses to touch a database
 * that already has users, so it cannot wipe real data.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token');
  const expected = process.env.SEED_TOKEN;

  if (!expected) {
    return NextResponse.json({ error: 'SEED_TOKEN is not set on this deployment' }, { status: 400 });
  }
  if (!token || token !== expected) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const users = await prisma.user.count();
  if (users > 0) {
    return NextResponse.json({ status: 'already seeded', users });
  }

  await seedDatabase(prisma);
  const [usersAfter, products, orders] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count(),
  ]);
  return NextResponse.json({ status: 'seeded', users: usersAfter, products, orders });
}
