import puppeteer from 'puppeteer-core';
const BASE = 'http://127.0.0.1:3000';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
for (const [label, cookieLang, path] of [['ar', null, '/'], ['en', 'en', '/']]) {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  if (cookieLang) await p.setCookie({ name: 'apexai_lang', value: cookieLang, domain: '127.0.0.1', path: '/' });
  await p.goto(BASE + path, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 800));
  const info = await p.evaluate(() => {
    const out = { scrollWidth: document.documentElement.scrollWidth, offenders: [] };
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.right > 390.5 || r.left < -0.5) {
        out.offenders.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 80), l: Math.round(r.left), r: Math.round(r.right), t: (el.textContent || '').trim().slice(0, 30) });
      }
    }
    out.offenders = out.offenders.slice(0, 14);
    return out;
  });
  console.log('===', label, 'scrollWidth', info.scrollWidth);
  for (const o of info.offenders) console.log(JSON.stringify(o));
}
await browser.close();
