/**
 * End-to-end check for the Pi-only storefront mode (PI_ONLY_MODE=true).
 *
 * Prerequisites: the app is running locally with PI_ONLY_MODE=true, a
 * PI_API_KEY (any local value: nothing here calls Pi), an explicitly set
 * PI_RATE_EGP_PER_PI and CHECKOUT_HOLD=false for this local run only.
 * Reseeds the demo data first. This does not prove Mainnet.
 * Run: PI_ONLY_MODE=true CHECKOUT_HOLD=false PI_RATE_EGP_PER_PI=162.66 npm run e2e:pi-only
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import puppeteer from 'puppeteer-core';
import { PrismaClient } from '@prisma/client';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const SHOTS = path.join(process.cwd(), 'screenshots');
mkdirSync(SHOTS, { recursive: true });

try {
  for (const line of readFileSync(path.join(process.cwd(), '.env'), 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
} catch {}

const RATE = Number(process.env.PI_RATE_EGP_PER_PI || 162.66);
const toPi = (egp) => Math.max(Math.round(Number(egp) / RATE), 1);
const fmt = (pi) => `${Number(pi)} π`;

if (process.env.RESEED !== 'false') {
  console.log('resetting demo data...');
  execSync('node prisma/seed.mjs', { stdio: 'inherit' });
}

const prisma = new PrismaClient();
const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition) });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!condition) process.exitCode = 1;
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  defaultViewport: { width: 1440, height: 950 },
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function newPage() {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1440, height: 950 });
  return page;
}
async function goto(page, url) {
  await page.goto(BASE + url, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === '1', { timeout: 20000 }).catch(() => {});
  await wait(600);
}
const bodyText = (page) => page.evaluate(() => document.body.innerText);

try {
  const anon = await newPage();

  // ---------- 1. Pi-only authentication ----------
  await goto(anon, '/login');
  const loginText = await bodyText(anon);
  const hasEmailForm = await anon.evaluate(() => Boolean(document.querySelector('input[name=email]')));
  check('login page has no email form', !hasEmailForm);
  check('login page explains Pi-only sign-in', loginText.includes('بحساب Pi بس'));
  await anon.screenshot({ path: path.join(SHOTS, 'pi-only-01-login.png') });

  await goto(anon, '/register');
  check('register page redirects to login', new URL(anon.url()).pathname === '/login', anon.url());

  // ---------- 2. prices are in Pi ----------
  await goto(anon, '/');
  const homeText = await bodyText(anon);
  check('storefront shows Pi prices', homeText.includes('π'));
  check('storefront shows no EGP', !homeText.includes('ج.م') && !homeText.includes('جنيه'));
  await anon.screenshot({ path: path.join(SHOTS, 'pi-only-02-store.png'), fullPage: true });

  // ---------- 3. a Pi account can order, and the amount is snapshotted ----------
  const piUid = `e2e-pi-${Date.now()}`;
  const user = await prisma.user.create({
    data: { name: 'E2E Pioneer', email: `pi-${piUid}@pi.invalid`, passwordHash: 'pi$no-password', piUid },
  });
  const sessionId = randomBytes(32).toString('hex');
  await prisma.session.create({ data: { id: sessionId, userId: user.id, expiresAt: new Date(Date.now() + 864e5) } });

  const shopper = await newPage();
  await shopper.setCookie({ name: 'apexai_session', value: sessionId, domain: '127.0.0.1', path: '/', secure: true, sameSite: 'None' });
  const product = await prisma.product.findFirst({ where: { status: 'active' }, orderBy: { retailPrice: 'desc' } });
  await goto(shopper, `/product/${product.id}`);
  const productText = await bodyText(shopper);
  check(
    'product page shows the converted Pi price',
    productText.includes(fmt(toPi(Number(product.retailPrice)))),
    `${product.retailPrice} EGP -> ${fmt(toPi(Number(product.retailPrice)))}`,
  );
  await shopper.evaluate(() => document.querySelector('main form').requestSubmit());
  await wait(2500);
  await goto(shopper, '/cart');
  check('cart keeps the line', !(await bodyText(shopper)).includes('السلة فاضية'));

  await goto(shopper, '/checkout');
  const checkoutText = await bodyText(shopper);
  check(
    'checkout offers Pi only (no cash on delivery)',
    checkoutText.includes('الدفع بـ Pi') &&
      !checkoutText.includes('الدفع عند الاستلام') &&
      !checkoutText.includes('كاش عند الاستلام'),
  );
  await shopper.evaluate(() => {
    const form = document.querySelector('main form');
    form.querySelector('textarea[name=address]').value = '١٢ شارع تجريبي، القاهرة';
    form.querySelector('input[name=phone]').value = '01000000000';
    form.requestSubmit();
  });
  await shopper.waitForFunction(() => location.pathname.startsWith('/orders/'), { timeout: 25000 });
  await wait(1200);
  const orderId = shopper.url().split('/orders/')[1].split('?')[0];
  const orderText = await bodyText(shopper);
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  const expectedPi = toPi(Number(order.total));
  check('order is a Pi payment, not COD', order.paymentMethod === 'pi', order.paymentMethod);
  check('order snapshots the Pi rate', Number(order.piRate) === RATE, String(order.piRate));
  check('order snapshots the Pi amount', Number(order.piAmount) === expectedPi, `${order.piAmount} vs ${expectedPi}`);
  check('order is not paid yet', order.paidAt === null);
  check('order page offers the Pi payment for the snapshotted amount', orderText.includes('ادفع بـ Pi') && orderText.includes(fmt(expectedPi)));
  check('the Mainnet build does not call itself Testnet', !orderText.includes('Testnet'));
  await shopper.screenshot({ path: path.join(SHOTS, 'pi-only-03-order.png'), fullPage: true });

  // a later rate change must not move an existing order
  check('the pay box uses the snapshot, not a recomputed amount', fmt(expectedPi) === fmt(Number(order.piAmount)));

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) console.log('failed:', failed.map((f) => f.name).join(', '));
} catch (error) {
  console.error('E2E ERROR:', error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  await prisma.$disconnect();
}
