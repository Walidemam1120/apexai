/**
 * Phone-first screenshots of the shop itself, for checking the new palette and
 * the real catalogue on the deployed branch (or a local build).
 *
 *   BASE_URL=https://... node scripts/shop-shots.mjs
 *   OUT=./screenshots/catalogue node scripts/shop-shots.mjs
 */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = (process.env.BASE_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
const OUT = path.resolve(process.env.OUT ?? 'screenshots/catalogue');
const ONLY = process.env.ONLY ?? '';
mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PHONE = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const DESK = { width: 1280, height: 800, deviceScaleFactor: 2 };

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function open(viewport, lang) {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport(viewport);
  if (lang === 'en') {
    await page.setCookie({ name: 'apexai_lang', value: 'en', domain: new URL(BASE).hostname, path: '/' });
  }
  return page;
}

async function go(page, url) {
  await page.goto(BASE + url, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.dataset.hydrated === '1', { timeout: 20000 }).catch(() => {});
  await wait(900);
}

const firstProduct = await (async () => {
  const page = await open(PHONE, 'ar');
  await go(page, '/');
  const href = await page.$eval('a[href^="/product/"]', (a) => a.getAttribute('href')).catch(() => null);
  await page.close();
  return href;
})();

const frames = [
  ['home-ar-phone', '/', PHONE, 'ar'],
  ['home-en-phone', '/', PHONE, 'en'],
  ['wholesale-ar-phone', '/wholesale', PHONE, 'ar'],
  ...(firstProduct ? [['product-ar-phone', firstProduct, PHONE, 'ar']] : []),
  ['home-ar-desktop', '/', DESK, 'ar'],
];

for (const [name, url, viewport, lang] of frames) {
  if (ONLY && !name.includes(ONLY)) continue;
  const page = await open(viewport, lang);
  await go(page, url);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log('shot', `${name}.png`, url);
  await page.close();
}

await browser.close();
