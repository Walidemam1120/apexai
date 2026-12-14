import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { importCatalogue } from '../../../../../prisma/catalogue.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Writes the shop's own catalogue into the database from prisma/catalogue.mjs.
 *
 * Why a route and not a local script: DATABASE_URL is a sensitive Vercel
 * variable, so it cannot be read back onto a laptop. Running the import from the
 * deployment itself is the only way to reach the shop's real database without
 * moving that secret around.
 *
 * Safe to run more than once. It never deletes a user, order or session: the
 * demo rows are only hidden (orders point at them), and the products it owns are
 * matched by title and updated in place.
 *
 * Guarded by ENGAGEMENT_TOKEN (branch-only) or SEED_TOKEN; without the right
 * token it answers 404 like a path that does not exist. Nothing links to it and
 * it is marked noindex and no-store.
 */
function authorized(request: Request): boolean {
  const url = new URL(request.url);
  const given = request.headers.get('x-admin-token') ?? url.searchParams.get('token') ?? '';
  if (!given) return false;
  return [process.env.ENGAGEMENT_TOKEN, process.env.SEED_TOKEN].some(
    (expected) => typeof expected === 'string' && expected.length > 0 && given === expected,
  );
}

const NOT_FOUND = () =>
  new NextResponse('Not found', {
    status: 404,
    headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' },
  });

async function run(request: Request) {
  if (!authorized(request)) return NOT_FOUND();
  const result = await importCatalogue(prisma);
  return NextResponse.json(
    { asOf: new Date().toISOString(), ...result },
    { headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' } },
  );
}

export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}
