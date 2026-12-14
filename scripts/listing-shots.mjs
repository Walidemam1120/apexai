/**
 * Screenshots for the Pi Ecosystem listing and the hackathon submission.
 *
 *   node scripts/listing-shots.mjs deployed   # public pages from the deployed branch URL
 *   node scripts/listing-shots.mjs local      # signed-in pages (cart, checkout, order) from the local build
 *
 * Phone frames are 1170x2532 (390x844 at 3x), desktop frames 2560x1600 (1280x800 at 2x).
 */
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import puppeteer from 'puppeteer-core';

const MODE = process.argv[2];
const OUT = path.join(process.cwd(), 'screenshots', 'listing');
mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PHONE = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const DESK = { width: 1280, height: 800, deviceScaleFactor: 2 };

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function open(base, viewport, lang) {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport(viewport);
  if (lang === 'en') await p.setCookie({ name: 'apexai_lang', value: 'en', domain: new URL(base).hostname, path: '/' });
  return p;
}
async function go(p, base, url) {
  await p.goto(base + url, { waitUntil: 'networkidle0', timeout: 45000 });
  await p.waitForFunction(() => document.documentElement.dataset.hydrated === '1', { timeout: 15000 }).catch(() => {});
  await wait(700);
}
async function shot(p, name) {
  await p.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log('shot', `${name}.png`);
}

if (MODE === 'deployed') {
  const BASE = process.env.BASE_URL;
  if (!BASE) throw new Error('BASE_URL required');
  const skipLogin = process.env.SKIP_LOGIN === '1';
  const pages = [
    ['home-ar', '/', 'ar'],
    ['home-en', '/', 'en'],
    ['login-ar', '/login', 'ar'],
    ['login-en', '/login', 'en'],
    ['cart-empty-ar', '/cart', 'ar'],
  ];
  for (const [viewportName, viewport] of [['phone', PHONE], ['desktop', DESK]]) {
    for (const [name, url, lang] of pages) {
      if (skipLogin && name.startsWith('login')) continue;
      const p = await open(BASE, viewport, lang);
      await go(p, BASE, url);
      await shot(p, `pi-listing-${name}-${viewportName}`);
      if (url === '/') {
        const href = await p.evaluate(() => {
          const a = [...document.querySelectorAll('a[href*="/product/"]')][0];
          return a ? a.getAttribute('href') : null;
        });
        // A frame of the catalogue itself, so the listing set shows the grid.
        await p.evaluate(() => {
          const card = document.querySelector('a[href*="/product/"]');
          const section = card && card.closest('section');
          const heading = section && section.querySelector('h2');
          const anchor = heading || card;
          if (!anchor) return;
          const top = anchor.getBoundingClientRect().top + window.scrollY;
          window.scrollTo(0, Math.max(0, top - 110));
        });
        await wait(700);
        await shot(p, `pi-listing-catalog-${lang === 'en' ? 'en' : 'ar'}-${viewportName}`);
        if (href) {
          await go(p, BASE, href);
          await shot(p, `pi-listing-product-${lang === 'en' ? 'en' : 'ar'}-${viewportName}`);
        }
      }
      await p.close();
    }
  }
}

if (MODE === 'local') {
  const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
  try {
    for (const line of readFileSync(path.join(process.cwd(), '.env'), 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch {}
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const product = await prisma.product.findFirst({ where: { status: 'active' }, orderBy: { retailPrice: 'desc' } });
  const piUid = `listing-${Date.now()}`;
  const user = await prisma.user.create({ data: { name: 'Pioneer', email: `pi-${piUid}@pi.invalid`, passwordHash: 'pi$no-password', piUid } });
  const sid = randomBytes(32).toString('hex');
  await prisma.session.create({ data: { id: sid, userId: user.id, expiresAt: new Date(Date.now() + 864e5) } });

  const p = await open(BASE, PHONE, 'ar');
  await p.setCookie({ name: 'apexai_session', value: sid, domain: '127.0.0.1', path: '/', secure: true, sameSite: 'None' });
  await go(p, BASE, `/product/${product.id}`);
  await p.evaluate(() => document.querySelector('main form').requestSubmit());
  await wait(2200);
  await go(p, BASE, '/cart');
  await shot(p, 'pi-listing-cart-phone');
  await go(p, BASE, '/checkout');
  await shot(p, 'pi-listing-checkout-phone');
  await p.evaluate(() => {
    const f = document.querySelector('main form');
    f.querySelector('textarea[name=address]').value = '٢٤ شارع الثورة، مصر الجديدة، القاهرة';
    f.querySelector('input[name=phone]').value = '01154418976';
    f.requestSubmit();
  });
  await p.waitForFunction(() => location.pathname.startsWith('/orders/'), { timeout: 25000 });
  await wait(1200);
  await shot(p, 'pi-listing-order-phone');
  await p.close();

  const d = await open(BASE, DESK, 'ar');
  await d.setCookie({ name: 'apexai_session', value: sid, domain: '127.0.0.1', path: '/', secure: true, sameSite: 'None' });
  await go(d, BASE, '/checkout');
  await shot(d, 'pi-listing-checkout-desktop');
  await d.close();
  await prisma.$disconnect();
}

await browser.close();
