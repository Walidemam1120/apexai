/**
 * Layout audit: loads every authenticated page at 1320 and 390 wide and reports
 * document-level horizontal overflow plus the widest offenders.
 * Run with the app running: node scripts/audit-layout.mjs
 */
import puppeteer from 'puppeteer-core'
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'node:fs'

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

for (const line of readFileSync('.env','utf8').split('\n')) { const m=line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/); if(m&&!process.env[m[1]])process.env[m[1]]=m[2] }
const prisma = new PrismaClient()
const order = await prisma.order.findFirst({ orderBy:{createdAt:'desc'} })
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:true,defaultViewport:{width:1320,height:900},args:['--no-sandbox','--disable-dev-shm-usage','--window-size=1320,900']})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function login(page,email,pw){
  await page.goto('http://127.0.0.1:3000/login',{waitUntil:'networkidle0'}); await wait(900)
  await page.type('input[name=email]',email); await page.type('input[name=password]',pw)
  await page.evaluate(()=>document.querySelector('main form').requestSubmit()); await wait(2500)
}
async function audit(page, path, label){
  await page.goto('http://127.0.0.1:3000'+path,{waitUntil:'networkidle0'}); await wait(700)
  const r = await page.evaluate(()=>{
    const doc=document.documentElement
    const over=[...document.querySelectorAll('body *')].filter(el=>{const b=el.getBoundingClientRect(); return b.width>0 && (b.left < -1 || b.right > doc.clientWidth+1)}).slice(0,4).map(el=>el.tagName+'.'+(el.className||'').toString().slice(0,60)+' L'+Math.round(el.getBoundingClientRect().left)+' R'+Math.round(el.getBoundingClientRect().right))
    return {sw:doc.scrollWidth, cw:doc.clientWidth, over}
  })
  console.log(`${label} scrollW=${r.sw} clientW=${r.cw} ${r.sw>r.cw?'OVERFLOW':''}`, r.over.length? '\n   '+r.over.join('\n   '):'')
}
const ctx = await b.createBrowserContext(); const p1 = await ctx.newPage()
await login(p1,'customer@apexai.test',demoPassword())
for (const [path,label] of [['/cart','cart'],['/checkout','checkout'],[`/orders/${order.id}`,'order'],['/account/orders','myorders']]) await audit(p1,path,label)
const ctx2 = await b.createBrowserContext(); const p2 = await ctx2.newPage()
await login(p2,'nile@apexai.test',demoPassword())
for (const [path,label] of [['/seller','seller-dash'],['/seller/products','seller-products'],['/seller/orders','seller-orders'],['/seller/products/new','seller-new']]) await audit(p2,path,label)
const ctx3 = await b.createBrowserContext(); const p3 = await ctx3.newPage()
await login(p3,'admin@apexai.test',demoPassword())
for (const [path,label] of [['/admin','admin-dash'],['/admin/sellers','admin-sellers'],['/admin/categories','admin-cats'],['/admin/orders','admin-orders'],['/admin/settings','admin-settings']]) await audit(p3,path,label)
// mobile
for (const p of [p1,p2,p3]) await p.setViewport({width:390,height:844})
for (const [p,path,label] of [[p1,'/cart','m-cart'],[p1,`/orders/${order.id}`,'m-order'],[p2,'/seller','m-seller'],[p3,'/admin/sellers','m-admin-sellers'],[p3,'/admin/orders','m-admin-orders']]) await audit(p,path,label)
const anon = await (await b.createBrowserContext()).newPage()
await anon.setViewport({width:390,height:844})
for (const [path,label] of [['/','m-home'],['/wholesale','m-wholesale']]) await audit(anon,path,label)
await b.close(); await prisma.$disconnect()
