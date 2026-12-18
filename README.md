# apexai — clothing marketplace MVP

Multi-vendor youth clothing marketplace on Pi: retail, wholesale and independent-merchant sections, Pi sign-in, Pi prices and Pi payments, orders split per seller, commission per seller order. This `pi-only-mainnet` branch is the Pi Next / Mainnet submission branch; do not merge it into `main` for the submission.

Stack: Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS · PostgreSQL · Prisma · Arabic RTL by default with an English toggle.

---

## 1. Requirements

- Node.js 20+ (built and tested on Node 22)
- PostgreSQL 14+ (any server will do; a bundled local one is included, see below)

## 2. Run it locally

```bash
npm install

# a) if you have your own PostgreSQL: put its URL in .env
cp .env.example .env        # then edit DATABASE_URL

# b) or start the bundled local PostgreSQL (no system install needed)
npm run db:local            # listens on 127.0.0.1:55432, data in .localdb/

npm run db:migrate          # apply migrations
npm run db:seed             # demo data (resets marketplace tables)

npm run dev                 # http://localhost:3000
```

Production build:

```bash
npm run build && npm run start
```

Stop the bundled database with `npm run db:local:stop`.

## 3. Demo accounts

The seed creates the accounts below. Their password is `DEMO_PASSWORD` when that
variable is set; otherwise the seed generates a random one and writes it to
`.localdb/demo-credentials.txt` (git-ignored). No working password lives in this
repository, so a public clone never opens a public deployment.

| Role | Email |
| --- | --- |
| Admin | admin@apexai.test |
| Seller (approved) | seller@apexai.test |
| Seller (approved) | nile@apexai.test |
| Seller (pending) | harir@apexai.test |
| Customer | customer@apexai.test |
| Customer | sara@apexai.test |

The seed creates 6 youth-fashion categories, 12 products, and two sample orders (one delivered, one pending across two sellers).

## 4. Deploy on Vercel (free tier)

Environment variables the app reads:

| Name | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string (hosted Postgres) |
| `DEMO_PASSWORD` | yes, when seeding a deployment | password for the demo accounts the seed creates. Unset locally, the seed generates one and writes `.localdb/demo-credentials.txt`; on a deployment, unset means you never learn it |
| `SEED_TOKEN` | only for the one-off seed | any long random string; unlocks `/api/seed` |
| `PI_API_KEY` | yes for Pi features | Pi Server API Key from the Pi Developer Portal. Set it only in the deployment environment; never commit it or send it in chat. |
| `PI_ONLY_MODE` | yes | `true` on this branch (also the branch default): Pi sign-in only, Pi prices/payments, no cash on delivery. |
| `CHECKOUT_HOLD` | yes | Fail-closed: checkout opens only with `CHECKOUT_HOLD=false` **and** an explicitly configured `PI_RATE_EGP_PER_PI`. Keep `true` while prices are demo/proposed. |
| `PI_RATE_EGP_PER_PI` | yes before selling | Owner-approved EGP-per-Pi selling rate. If unset, display uses the demo fallback 162.66 and checkout stays held; the fallback is not an approved selling rate. |
| `PI_ADMIN_UIDS`, `PI_ADMIN_USERNAMES`, `PI_SELLER_UIDS` | as needed | Comma-separated Pi uid/username allowlists for admin/seller roles. |
| `PI_SANDBOX` | no | `true` runs the Pi SDK in sandbox mode (sandbox.minepi.com). Default `false`. |
| `PI_PAYMENT_AMOUNT` | no | Pi amount charged by the Testnet payment button. Default `0.01`. |
| `LOCAL_DB_PORT` | no | used only by `scripts/local-db.mjs` on your own machine |

Vercel settings: framework Next.js, build command `npm run vercel-build` (already in package.json, it runs `prisma generate && prisma migrate deploy && next build`), install command `npm install`. `postinstall` runs `prisma generate` as well.

After the first deploy, open `https://<your-app>.vercel.app/api/seed?token=<SEED_TOKEN>` once in a browser to fill the demo data. It refuses to run if the database already has users, so it cannot wipe anything. Then remove `SEED_TOKEN` and redeploy if you want the endpoint to stop accepting calls.

Storage: catalogue/seed images are files in the repo under `public/uploads`. Merchant and seller uploads are stored in PostgreSQL (`product_images.data`) and served from `/api/media/[id]`, because the deployment filesystem is read-only and ephemeral. Free Postgres providers may pause or expire idle databases, so a demo can sleep.

## 5. End-to-end check

```bash
npm run start            # in one terminal
npm run e2e              # in another
```

The script reseeds the database, drives the real UI in headless Chrome, and asserts the database result of every flow. It writes screenshots to `screenshots/`. Set `CHROME_PATH` if Chrome is not at `/usr/bin/google-chrome`, and `RESEED=false` to keep existing data.

## 6. What the app does

**Storefronts**
- `/` retail section: retail price only, quantity starts at 1.
- `/wholesale` quantities section: wholesale price and the minimum quantity per product; quantity starts at the minimum.
- Both sections use the same products and the same cart; search, category filter and sorting work in both.

**Pricing rule (product level, computed on the server)**
- A cart line is product + size + colour.
- The quantities of one product are summed across all of its lines. When that total reaches `wholesale_min_qty`, every line of that product is priced at `wholesale_price`; otherwise at `retail_price`.
- Prices are always recalculated from the database when the order is placed. Nothing price-related is trusted from the browser.

**Orders**
- One order per checkout, split into one `seller_order` per seller, single address and single cash-on-delivery collection.
- The commission rate is read from settings (default 7%) and snapshotted onto each seller order at creation, so changing the rate later never rewrites old orders.
- Cancelling before delivery zeroes the commission and the seller net and puts the stock back.
- Seller balance = sum of `seller_net` over delivered seller orders only.

**Admin**
- Approve or reject sellers; a seller cannot add products until approved.
- Manage categories (delete only when empty).
- Change order status (pending / confirmed / delivered / cancelled).
- Change the commission rate.
- Dashboard: total order value, total commission, open orders, customers, sellers.

**Seller**
- Dashboard: balance due, net in progress, order count, product count.
- Products: create/edit with images (stored in the database, served via `/api/media/[id]`), sizes and colours, retail price, wholesale price, minimum quantity, stock; hide a product that already appears in orders.
- Seller orders: item breakdown, subtotal, commission, net; mark delivered or cancel before delivery.

**Customer**
- Browse, search, filter, product page with size/colour selection.
- Cart with the wholesale rule applied, checkout with address and phone, order history.

**Public pages**
- `/about`, `/privacy` and `/terms` in Arabic, with English privacy/terms at `/privacy/en` and `/terms/en`; linked from the footer and open without signing in. The operator must confirm the published contact details are the ones he wants public.

## 7. Data model (Prisma, PostgreSQL)

`users` · `sessions` · `seller_profiles` · `categories` · `products` · `product_images` · `product_variants` (size + colour, display only) · `orders` · `seller_orders` · `order_items` · `settings`

## 8. Assumptions made

1. Stock is per product, not per size/colour. Ordering decrements product stock; cancelling puts it back.
2. Catalogue prices are stored in EGP and converted to whole Pi with the single configured `PI_RATE_EGP_PER_PI`; the rate and Pi amount are snapshotted on each Pi-only order.
3. Pi-only checkout has no cash on delivery. Checkout is fail-closed until the owner approves prices/rate and sets `CHECKOUT_HOLD=false`.
4. No guest checkout — an account is required.
5. Sizes and colours are display-only variants, defined by the seller as combinations; stock is not tracked per variant.
6. Pi-only mode uses Pi sign-in; email/password code remains for local/Testnet runs (passwords hashed with scrypt, sessions in the database, httpOnly cookie).
7. Catalogue images are repo files; seller/merchant uploads are stored in PostgreSQL and served via `/api/media/[id]`.
8. A seller can mark their own seller order delivered or cancel it before delivery; the admin can change the whole order's status.
9. Product names carry Arabic and English fields so the language toggle reads naturally.
10. Deleting a product that already appears in an order hides it instead, to keep order history intact.

## 9. Not built (out of MVP scope)

Shipping providers, per-variant stock, product reviews, coupons, notifications, seller payout ledger, cancellation after delivery, multi-currency beyond the EGP-to-Pi conversion.

## 10. Project layout

```
prisma/schema.prisma      data model
prisma/migrations         SQL migrations
prisma/seed.mjs           demo data
scripts/local-db.mjs      bundled local PostgreSQL
scripts/e2e.mjs           end-to-end run + screenshots
src/app                   routes and server actions
src/components            UI components
src/lib                   db, auth, cart, pricing, orders, i18n, uploads, pi
```

## 11. Pi Network integration

Pi sign-in and payments are server-verified. The browser loads the Pi SDK (`https://sdk.minepi.com/pi-sdk.js`), calls `Pi.init()` then `Pi.authenticate(['username', 'payments'])`, and posts the access token to `POST /api/pi/auth`. That route verifies the token against `GET https://api.minepi.com/v2/me` before creating a session; the client-side Pi user object is never trusted.

Payment flow (order page, `Pi.createPayment` with `metadata: { orderId }`):

- `POST /api/pi/payments/approve` fetches the payment from Pi and checks order metadata, Pi uid, direction and the snapshotted order amount before calling Pi approve.
- `POST /api/pi/payments/complete` calls Pi complete with the txid and marks the order paid only when Pi reports the payment complete and the transaction verified.
- `POST /api/pi/payments/incomplete` finishes an incomplete payment reported by the SDK (approve/complete) and marks it paid only if Pi verifies it.

`PI_API_KEY` stays server-side: read from the deployment environment, sent only to `api.minepi.com` as the `Key` header, never logged, returned or shipped to the browser. Mainnet behaviour can only be proven in Pi Browser with the production domain and the Pi Developer Portal app configured for that domain; local checks do not prove it.

A Pi app is opened inside a cross-origin iframe on `<app>.pinet.com`, so session/cart/language cookies use `SameSite=None; Secure; Partitioned` (`src/lib/cookies.ts`).

## 12. Pi-only mode (this branch, Mainnet submission)

This branch defaults to Pi-only mode. `PI_ONLY_MODE=false` is only for a deliberate local/Testnet run.

| Variable | What it does |
| --- | --- |
| `PI_ONLY_MODE` | `true` (branch default) = Pi sign-in only, Pi prices/payments, no cash on delivery. |
| `CHECKOUT_HOLD` | Fail-closed. Checkout opens only when this is exactly `false` **and** `PI_RATE_EGP_PER_PI` is explicitly set. Keep `true` while prices are demo/proposed. |
| `PI_RATE_EGP_PER_PI` | The single owner-approved conversion: how many EGP one Pi is worth for selling. Unset = demo display fallback 162.66 and checkout held. The fallback is not an approved selling rate. |
| `PI_ADMIN_UIDS`, `PI_ADMIN_USERNAMES`, `PI_SELLER_UIDS` | Comma-separated Pi uid/username allowlists for admin/seller roles on sign-in. Everyone else is a customer. |

Prices display and charge in whole Pi: `round(EGP / PI_RATE_EGP_PER_PI)`, minimum 1 Pi. Catalogue wholesale prices are editable per item via `wholesalePriceEgp` in `prisma/catalogue.mjs`; items without one derive a clearly-labelled demo proposal at 20% off retail for review. The owner must approve/replace wholesale prices and the rate before opening checkout.

Deploying for Pi Next: preserve the existing linked Mainnet/Testnet apps and deployments; do not merge branches, unify deployments, or change the verified Mainnet App URL without a separate re-verification plan confirmed by the owner. Testnet must use a different subdomain/domain. Set the variables above in Vercel only, keep Pi Developer Portal pointing at the verified Mainnet URL (App URL, validation key, PiNet), then test sign-in in Pi Browser. Checkout stays held until prices/rate are approved.

Tests: `npm run build` and `npx tsc --noEmit` for code checks. `npm run e2e:pi-only` needs a running app + local database + Chrome and a deliberate local checkout configuration; it does not prove Mainnet.
