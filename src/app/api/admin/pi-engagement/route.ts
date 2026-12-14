import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Read-only count of Pioneers who have signed in with Pi.
 *
 * Exists to answer one question: how many distinct Pi accounts have used the
 * app. It returns counts only, never a uid, name, email or order detail.
 *
 * Guarded by ENGAGEMENT_TOKEN (branch-only) or the existing SEED_TOKEN.
 * Without the right token the route answers 404,
 * exactly like a path that does not exist. Nothing in the store links to it,
 * and it is marked noindex and no-store.
 *
 * It reads only. It creates, updates and deletes nothing, and it touches no
 * payment code.
 */
function authorized(request: Request): boolean {
  const url = new URL(request.url);
  const given = request.headers.get('x-admin-token') ?? url.searchParams.get('token') ?? '';
  if (!given) return false;
  // ENGAGEMENT_TOKEN is a branch-only secret made for this counter. SEED_TOKEN
  // is accepted too, so the existing secret keeps working without a new one.
  return [process.env.ENGAGEMENT_TOKEN, process.env.SEED_TOKEN].some(
    (expected) => typeof expected === 'string' && expected.length > 0 && given === expected,
  );
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return new NextResponse('Not found', {
      status: 404,
      headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' },
    });
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [pioneers, pioneersLast7Days, pioneersWithOrders, ordersFromPioneers] = await Promise.all([
    // A user row carrying a pi_uid exists only after a verified Pi sign-in.
    prisma.user.count({ where: { piUid: { not: null } } }),
    // Every sign-in creates a session, so sessions are the closest stored
    // signal of when a Pioneer last came back.
    prisma.session
      .findMany({
        where: { createdAt: { gte: sevenDaysAgo }, user: { piUid: { not: null } } },
        select: { userId: true },
        distinct: ['userId'],
      })
      .then((rows) => rows.length),
    prisma.user.count({ where: { piUid: { not: null }, orders: { some: {} } } }),
    prisma.order.count({ where: { customer: { piUid: { not: null } } } }),
  ]);

  return NextResponse.json(
    {
      asOf: new Date().toISOString(),
      pioneersSignedIn: pioneers,
      pioneersActiveLast7Days: pioneersLast7Days,
      pioneersWithOrders: pioneersWithOrders,
      ordersFromPioneers: ordersFromPioneers,
    },
    { headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' } },
  );
}
