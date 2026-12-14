/**
 * End-to-end smoke test for the apexai MVP.
 * Drives the real UI in headless Chrome (one fresh browser context per role),
 * takes screenshots, and checks the database result of each flow.
 *
 * Prerequisites: the app is running (npm run start). The script reseeds the demo
 * data first so it is repeatable; set RESEED=false to skip that.
 * Run: npm run e2e
 */
import { readFileSync, mkdirSync } from 'node:fs';
import http from 'node:http';
import { execSync } from 'node:child_process';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { PrismaClient } from '@prisma/client';

// The demo password is never in the repo: DEMO_PASSWORD (from the environment or
// .env), or the value the seed wrote to .localdb/demo-credentials.txt locally.
function demoPassword() {
  const fromEnv = (process.env.DEMO_PASSWORD ?? '').trim();
  if (fromEnv) return fromEnv;
  try {
    const line = readFileSync('.localdb/demo-credentials.txt', 'utf8').trim();
    return line.split('=').slice(1).join('=').trim();
  } catch {
    return '';
  }
}

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const SHOTS = path.join(process.cwd(), 'screenshots');
mkdirSync(SHOTS, { recursive: true });

try {
  for (const line of readFileSync(path.join(process.cwd(), '.env'), 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
} catch {}

if (process.env.RESEED !== 'false') {
  console.log('resetting demo data...');
  execSync('node prisma/seed.mjs', { stdio: 'inherit' });
}

const prisma = new PrismaClient();
const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!condition) process.exitCode = 1;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  defaultViewport: { width: 1440, height: 950, deviceScaleFactor: 1 },
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--font-render-hinting=none',
    '--window-size=1440,950',
    '--force-device-scale-factor=1',
  ],
});

async function newPage() {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1440, height: 950, deviceScaleFactor: 1 });
  page.on('pageerror', (error) => console.log('PAGE ERROR:', error.message.slice(0, 200)));
  return page;
}

async function settle(page, ms = 500) {
  await page.waitForNetworkIdle({ idleTime: 400, timeout: 15000 }).catch(() => {});
  await wait(ms);
}

async function goto(page, url) {
  await page.goto(BASE + url, { waitUntil: 'networkidle0', timeout: 30000 });
  await page
    .waitForFunction(() => document.documentElement.dataset.hydrated === '1', { timeout: 30000 })
    .catch(() => {});
  await wait(700);
}

async function shot(page, name, fullPage = true) {
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage, captureBeyondViewport: fullPage });
  console.log('shot:', name);
}

async function bodyText(page) {
  return page.evaluate(() => document.body.innerText);
}

async function clickText(page, selector, text) {
  const clicked = await page.evaluate(
    (sel, wanted) => {
      const nodes = [...document.querySelectorAll(sel)];
      const target = nodes.find((node) => (node.textContent || '').trim() === wanted);
      if (!target) return false;
      target.click();
      return true;
    },
    selector,
    text,
  );
  if (!clicked) throw new Error(`could not find ${selector} with text "${text}"`);
  await wait(150);
}

async function submitMainForm(page) {
  await page.evaluate(() => {
    const form = document.querySelector('main form');
    if (!form) throw new Error('no form in main');
    form.requestSubmit();
  });
}

async function login(page, email, password, expectPath) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await goto(page, '/login');
    await page.type('input[name=email]', email);
    await page.type('input[name=password]', password);
    await submitMainForm(page);
    try {
      await page.waitForFunction((expected) => location.pathname === expected, { timeout: 12000 }, expectPath);
      await settle(page);
      return;
    } catch (error) {
      if (attempt === 3) {
        const text = await bodyText(page);
        throw new Error(
          `login as ${email} did not reach ${expectPath}. page says: ${text.slice(0, 250).replace(/\n/g, ' | ')}`,
        );
      }
    }
  }
}

try {
  const anon = await newPage();
  const shopper = await newPage();
  const admin = await newPage();
  const seller = await newPage();

  // ---------- 1. retail storefront ----------
  await goto(anon, '/');
  await shot(anon, '01-retail-store', true);
  const retailHome = await bodyText(anon);
  check('retail storefront renders (RTL Arabic)', retailHome.includes('قسم القطاعي'));
  check('retail cards show retail price 320', retailHome.includes('320 ج.م'));

  await goto(anon, '/?cat=tshirts');
  const tshirtCat = await bodyText(anon);
  check('category filter works', tshirtCat.includes('تيشيرت أوفرسايز أبيض') && !tshirtCat.includes('جاكيت بيج خفيف'));
  await shot(anon, '02-category-tshirts', true);

  await goto(anon, '/?q=' + encodeURIComponent('هودي'));
  const search = await bodyText(anon);
  check('search works', search.includes('هودي أوفرسايز رمادي') && !search.includes('تيشيرت أوفرسايز أبيض'));
  await shot(anon, '03-search', true);

  // ---------- 2. wholesale storefront ----------
  await goto(anon, '/wholesale');
  const wholesaleHome = await bodyText(anon);
  check('wholesale storefront renders', wholesaleHome.includes('قسم الكميات'));
  check('wholesale cards show wholesale price 210', wholesaleHome.includes('210 ج.م'));
  check('wholesale cards show the minimum quantity', wholesaleHome.includes('أقل كمية'));
  await shot(anon, '04-wholesale-store', true);

  // ---------- 3. Pi integration: hidden unless PI_API_KEY is set ----------
  const piConfigured = Boolean((process.env.PI_API_KEY ?? '').trim());
  await goto(anon, '/login');
  const anonLogin = await bodyText(anon);
  const piAuthStatus = await anon.evaluate(async () => {
    const response = await fetch('/api/pi/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: 'not-a-real-token' }),
    });
    return response.status;
  });
  if (piConfigured) {
    check('Pi sign-in button renders when PI_API_KEY is set', anonLogin.includes('الدخول بحساب Pi'));
    check('Pi auth refuses a token Pi does not confirm', piAuthStatus === 401, String(piAuthStatus));
  } else {
    check('Pi sign-in is hidden when PI_API_KEY is unset', !anonLogin.includes('الدخول بحساب Pi'));
    check('Pi auth endpoint is disabled without PI_API_KEY', piAuthStatus === 503, String(piAuthStatus));
  }

  // ---------- 4. shopper: retail line + wholesale line ----------
  const tee = await prisma.product.findFirst({ where: { titleAr: 'تيشيرت أوفرسايز أبيض' } });
  const jacket = await prisma.product.findFirst({ where: { titleAr: 'جاكيت بيج خفيف' } });

  await login(shopper, 'customer@apexai.test', demoPassword(), '/');
  check('customer login', true);

  await goto(shopper, `/product/${jacket.id}`);
  const retailQty = await shopper.evaluate(() => document.querySelector('select[name=qty]').value);
  check('retail section starts at quantity 1', retailQty === '1', retailQty);
  await submitMainForm(shopper);
  await shopper.waitForFunction(() => document.body.innerText.includes('تمت الإضافة للسلة'), { timeout: 25000 });
  await settle(shopper, 400);

  await goto(shopper, `/wholesale/product/${tee.id}`);
  const wholesaleQty = await shopper.evaluate(() => document.querySelector('select[name=qty]').value);
  check('wholesale section starts at the minimum quantity (6)', wholesaleQty === '6', wholesaleQty);
  await shot(shopper, '05-wholesale-product', false);
  await submitMainForm(shopper);
  await shopper.waitForFunction(() => document.body.innerText.includes('تمت الإضافة للسلة'), { timeout: 25000 });
  await settle(shopper, 400);

  await goto(shopper, '/cart');
  const cart = await bodyText(shopper);
  check('cart marks the wholesale lines', cart.includes('سعر الجملة مطبّق'));
  check('cart total is 2,150 (890 retail + 6×210 wholesale)', cart.includes('2,150'), '');
  await shot(shopper, '06-cart', true);

  // ---------- 5. checkout ----------
  await goto(shopper, '/checkout');
  await shopper.type('textarea[name=address]', '١٢٣ شارع تجريبي، حي النموذج، القاهرة');
  await shopper.$eval('input[name=phone]', (el) => {
    el.value = '';
  });
  await shopper.type('input[name=phone]', '01000000000');
  await shot(shopper, '07-checkout', false);
  await submitMainForm(shopper);
  await shopper.waitForFunction(() => location.pathname.startsWith('/orders/'), { timeout: 25000 });
  await settle(shopper);
  const orderId = shopper.url().split('/orders/')[1].split('?')[0];
  const orderText = await bodyText(shopper);
  check('order confirmation page', orderText.includes('تم إنشاء طلبك'));
  check('order page shows two seller parts', (orderText.match(/طلب التاجر/g) || []).length >= 2);
  await shot(shopper, '08-order-confirmation', true);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { sellerOrders: { include: { items: true } } },
  });
  check('order split into two seller orders', order.sellerOrders.length === 2, String(order.sellerOrders.length));
  check('order total stored as 2150', Number(order.total) === 2150, String(order.total));
  const wholesalePart = order.sellerOrders.find((sellerOrder) => Number(sellerOrder.subtotal) === 1260);
  check('wholesale subtotal 1260 on the tee seller order', Boolean(wholesalePart));
  check(
    'all tee lines priced wholesale at 210',
    wholesalePart?.items.every((item) => item.priceType === 'wholesale' && Number(item.unitPrice) === 210),
  );
  check(
    'commission snapshotted at 7% (88.20)',
    wholesalePart && Number(wholesalePart.commissionRate) === 7 && Number(wholesalePart.commissionAmount) === 88.2,
    `${wholesalePart?.commissionRate}% / ${wholesalePart?.commissionAmount}`,
  );
  check('seller net 1171.80', wholesalePart && Number(wholesalePart.sellerNet) === 1171.8);
  check('order is COD in EGP', order.currency === 'EGP' && order.paymentMethod === 'cod');
  check('order phone stored exactly once', order.phone === '01000000000', order.phone);
  check('order page shows the phone once', (orderText.match(/01000000000/g) || []).length === 1);
  check('tee stock decremented by 6', (await prisma.product.findUnique({ where: { id: tee.id } })).stock === 108);
  if (piConfigured) {
    check(
      'order page offers Pi payment and asks an email account to sign in with Pi first',
      orderText.includes('الدفع بـ Pi') && orderText.includes('سجّل دخول بحساب Pi'),
    );
  } else {
    check(
      'order page shows no Pi payment block without PI_API_KEY',
      !orderText.includes('ادفع بـ Pi') && !orderText.includes('الدفع بـ Pi'),
    );
  }
  check('a cash-on-delivery order is never marked paid', order.paidAt === null && order.piPaymentId === null);

  // ---------- 6. admin ----------
  await login(admin, 'admin@apexai.test', demoPassword(), '/admin');
  await shot(admin, '09-admin-dashboard', true);

  await goto(admin, '/admin/sellers');
  const before = await prisma.sellerProfile.findFirst({ where: { storeName: 'متجر الحرير' } });
  check('pending seller starts pending', before.status === 'pending');
  await admin.evaluate(() => {
    const row = [...document.querySelectorAll('tr')].find((tr) => tr.textContent.includes('متجر الحرير'));
    const button = [...row.querySelectorAll('button')].find((b) => b.textContent.trim() === 'موافقة');
    button.click();
  });
  await settle(admin, 1200);
  const after = await prisma.sellerProfile.findFirst({ where: { storeName: 'متجر الحرير' } });
  check('admin approved the pending seller', after.status === 'approved');
  await shot(admin, '10-admin-sellers', true);

  await goto(admin, '/admin/settings');
  await admin.click('input[name=commissionRate]', { clickCount: 3 });
  await admin.type('input[name=commissionRate]', '10');
  await submitMainForm(admin);
  await settle(admin, 1200);
  const rate = await prisma.setting.findUnique({ where: { key: 'commission_rate' } });
  check('commission setting changed to 10', rate.value === '10', rate.value);
  const snapshot = await prisma.sellerOrder.findUnique({ where: { id: wholesalePart.id } });
  check('existing order keeps its 7% snapshot', Number(snapshot.commissionRate) === 7, String(snapshot.commissionRate));
  await shot(admin, '11-admin-settings', false);

  // ---------- 7. seller ----------
  await login(seller, 'nile@apexai.test', demoPassword(), '/seller');
  let sellerText = await bodyText(seller);
  check('seller balance shows the delivered seed order (1,171.80)', sellerText.includes('1,171.80'));
  await shot(seller, '12-seller-dashboard', true);

  await goto(seller, '/seller/orders');
  await shot(seller, '13-seller-orders', true);
  await seller.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'تم التسليم');
    button.click();
  });
  await settle(seller, 1500);

  await goto(seller, '/seller');
  sellerText = await bodyText(seller);
  check('balance doubled after delivering the new order (2,343.60)', sellerText.includes('2,343.60'));
  await shot(seller, '14-seller-dashboard-after', true);

  // ---------- 8. English ----------
  await goto(anon, '/');
  await anon.evaluate(() => {
    const form = [...document.querySelectorAll('header form')].find((f) => (f.textContent || '').includes('English'));
    form.querySelector('button').click();
  });
  await anon.waitForFunction(() => document.documentElement.lang === 'en', { timeout: 20000 }).catch(() => {});
  await settle(anon);
  const english = await bodyText(anon);
  check('English toggle renders LTR copy', english.includes('Retail section') && english.includes('Wholesale'));
  await shot(anon, '15-retail-store-en', true);

  // ---------- 9. public legal pages ----------
  await goto(anon, '/privacy');
  const privacyText = await bodyText(anon);
  check('privacy page is public and in Arabic', privacyText.includes('سياسة الخصوصية') && privacyText.includes('الكوكيز'));
  await goto(anon, '/privacy/en');
  check('English privacy page renders LTR', (await bodyText(anon)).includes('Privacy Policy'));
  await goto(anon, '/terms');
  const termsText = await bodyText(anon);
  check('terms page is public and in Arabic', termsText.includes('شروط الاستخدام') && termsText.includes('7%'));
  await goto(anon, '/terms/en');
  check('English terms page renders', (await bodyText(anon)).includes('Terms of Service'));
  await goto(anon, '/');
  const footerLinks = await anon.evaluate(() => [...document.querySelectorAll('footer a')].map((a) => a.getAttribute('href')));
  check(
    'footer links to privacy and terms on every page',
    footerLinks.includes('/privacy') && footerLinks.includes('/terms'),
    footerLinks.join(' '),
  );

  // ---------- 10. embedded in a cross-site iframe (Pi Browser / PiNet) ----------
  const wrapper = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      '<!doctype html><html><body style="margin:0"><iframe src="' + BASE + '/" style="border:0;width:100vw;height:100vh"></iframe></body></html>',
    );
  });
  await new Promise((resolve) => wrapper.listen(3101, '127.0.0.1', resolve));
  try {
    const embedded = await newPage();
    await embedded.goto('http://localhost:3101/', { waitUntil: 'networkidle0', timeout: 30000 });
    await wait(1500);
    const frame = embedded.frames().find((candidate) => candidate.url().startsWith(BASE));
    check('app loads inside a cross-site iframe', Boolean(frame));
    if (frame) {
      await frame.evaluate((id) => {
        window.location.href = '/product/' + id;
      }, tee.id);
      await wait(2500);
      await frame.evaluate(() => document.querySelector('main form').requestSubmit());
      await wait(3000);
      await frame.evaluate(() => {
        window.location.href = '/cart';
      });
      await wait(2500);
      const embeddedCart = await frame.evaluate(() => document.body.innerText);
      check('cart survives inside the cross-site iframe', !embeddedCart.includes('السلة فاضية'));
    }
  } finally {
    wrapper.close();
  }

  const failed = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) console.log('failed:', failed.map((f) => f.name).join(', '));
} catch (error) {
  console.error('E2E ERROR:', error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  await prisma.$disconnect();
}
