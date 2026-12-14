/**
 * Phone-viewport screenshots of the Pi-only build, for the UI review.
 * Usage: node scripts/qa-shots.mjs before|after
 * Requires the app running with PI_ONLY_MODE=true.
 */
import { readFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import puppeteer from 'puppeteer-core';
import { PrismaClient } from '@prisma/client';

const TAG = process.argv[2] || 'shot';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = path.join(process.cwd(), 'screenshots');
mkdirSync(OUT, { recursive: true });
try {
  for (const line of readFileSync(path.join(process.cwd(), '.env'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

const prisma = new PrismaClient();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function page() {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  return p;
}
async function shot(p, name, full = false) {
  await p.screenshot({ path: path.join(OUT, `qa-${TAG}-${name}.png`), fullPage: full });
  console.log('shot', `qa-${TAG}-${name}.png`);
}
async function go(p, url) {
  await p.goto(BASE + url, { waitUntil: 'networkidle0', timeout: 30000 });
  await p.waitForFunction(() => document.documentElement.dataset.hydrated === '1', { timeout: 20000 }).catch(() => {});
  await wait(600);
}

try {
  const anon = await page();
  await go(anon, '/');
  await shot(anon, 'home', true);
  await go(anon, '/login');
  await shot(anon, 'login');
  await go(anon, '/cart');
  await shot(anon, 'cart-empty');

  const product = await prisma.product.findFirst({ where: { status: 'active' }, orderBy: { retailPrice: 'desc' } });
  await go(anon, `/product/${product.id}`);
  await shot(anon, 'product', true);
  const empty = await prisma.category.findFirst({ where: { products: { none: {} } } });
  if (empty) {
    await go(anon, `/?cat=${empty.slug}`);
    await shot(anon, 'category-empty');
  }

  const piUid = `qa-${Date.now()}`;
  const user = await prisma.user.create({ data: { name: 'QA Pioneer', email: `pi-${piUid}@pi.invalid`, passwordHash: 'pi$no-password', piUid } });
  const sid = randomBytes(32).toString('hex');
  await prisma.session.create({ data: { id: sid, userId: user.id, expiresAt: new Date(Date.now() + 864e5) } });
  const shopper = await page();
  await shopper.setCookie({ name: 'apexai_session', value: sid, domain: '127.0.0.1', path: '/', secure: true, sameSite: 'None' });

  await go(shopper, '/account/orders');
  await shot(shopper, 'orders-empty');
  await go(shopper, `/product/${product.id}`);
  await shopper.evaluate(() => document.querySelector('main form').requestSubmit());
  await wait(2200);
  await go(shopper, '/cart');
  await shot(shopper, 'cart', true);
  await go(shopper, '/checkout');
  await shot(shopper, 'checkout', true);
  await shopper.evaluate(() => {
    const f = document.querySelector('main form');
    f.querySelector('textarea[name=address]').value = '١٢٣ شارع تجريبي، حي النموذج، القاهرة';
    f.querySelector('input[name=phone]').value = '01000000000';
    f.requestSubmit();
  });
  await shopper.waitForFunction(() => location.pathname.startsWith('/orders/'), { timeout: 25000 });
  await wait(1200);
  await shot(shopper, 'order', true);

  const en = await page();
  await go(en, '/');
  await en.evaluate(() => {
    const form = [...document.querySelectorAll('header form')].find((f) => (f.textContent || '').includes('English'));
    form.querySelector('button').click();
  });
  await wait(2500);
  await shot(en, 'home-en', true);
} catch (e) {
  console.error('QA SHOT ERROR:', e.message);
} finally {
  await browser.close();
  await prisma.$disconnect();
}
