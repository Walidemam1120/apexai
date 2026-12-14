/**
 * Read-only checks and phone screenshots against a deployed build.
 * Usage: BASE_URL=https://... node scripts/qa-live.mjs <tag>
 */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const TAG = process.argv[2] || 'live';
const BASE = process.env.BASE_URL;
if (!BASE) throw new Error('BASE_URL required');
const OUT = path.join(process.cwd(), 'screenshots');
mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

async function open(lang) {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  if (lang === 'en') await p.setCookie({ name: 'apexai_lang', value: 'en', domain: new URL(BASE).hostname, path: '/' });
  return p;
}
async function go(p, url) {
  await p.goto(BASE + url, { waitUntil: 'networkidle0', timeout: 45000 });
  await wait(700);
}
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};
const facts = (p) =>
  p.evaluate(() => {
    const text = document.body.innerText;
    return {
      scrollWidth: document.documentElement.scrollWidth,
      egp: (text.match(/ج\.م|EGP/g) || []).length,
      pi: (text.match(/π/g) || []).length,
      cod: text.includes('الدفع عند الاستلام') || text.includes('cash on delivery'),
      strip: !!document.querySelector('header div.overflow-x-auto'),
      piSignIn: /Pi|باي|پاي/.test(text),
      emailField: !!document.querySelector('input[type=email], input[name=password]'),
    };
  });

for (const lang of ['ar', 'en']) {
  const p = await open(lang);
  await go(p, '/');
  const home = await facts(p);
  await p.screenshot({ path: path.join(OUT, `live-${TAG}-home-${lang}.png`) });
  check(`home ${lang}: no horizontal overflow`, home.scrollWidth === 390, `scrollWidth ${home.scrollWidth}`);
  check(`home ${lang}: prices in Pi, no EGP`, home.pi > 0 && home.egp === 0, `π=${home.pi} EGP=${home.egp}`);
  check(`home ${lang}: phone section strip present`, home.strip);

  await go(p, '/login');
  const login = await facts(p);
  const loginText = await p.evaluate(() => document.body.innerText);
  await p.screenshot({ path: path.join(OUT, `live-${TAG}-login-${lang}.png`) });
  check(`login ${lang}: no email/password form`, !login.emailField);
  check(`login ${lang}: Pi sign-in offered`, /Pi|باي|پاي/.test(loginText), loginText.replace(/\n/g, ' ').slice(0, 70));
  check(`login ${lang}: no overflow`, login.scrollWidth === 390, `scrollWidth ${login.scrollWidth}`);

  await go(p, '/cart');
  const cart = await facts(p);
  await p.screenshot({ path: path.join(OUT, `live-${TAG}-cart-${lang}.png`) });
  check(`cart ${lang}: no EGP`, cart.egp === 0, `EGP=${cart.egp}`);

  // product page: follow the first product link off the catalog
  await go(p, '/');
  const href = await p.evaluate(() => {
    const a = [...document.querySelectorAll('a[href*="/product/"]')][0];
    return a ? a.getAttribute('href') : null;
  });
  if (href) {
    await go(p, href);
    const prod = await facts(p);
    await p.screenshot({ path: path.join(OUT, `live-${TAG}-product-${lang}.png`) });
    check(`product ${lang}: Pi price, no EGP`, prod.pi > 0 && prod.egp === 0, `π=${prod.pi} EGP=${prod.egp}`);
    check(`product ${lang}: no overflow`, prod.scrollWidth === 390, `scrollWidth ${prod.scrollWidth}`);
  } else {
    check(`product ${lang}: found a product link`, false);
  }
  await p.close();
}
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) process.exitCode = 1;
