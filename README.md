# apexai — clothing marketplace MVP

Multi-vendor clothing marketplace: one catalogue, two storefront sections (retail and wholesale), orders split per seller, commission per seller order, cash on delivery.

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
| `PI_API_KEY` | no | Pi Server API Key. Set it to switch on Pi sign-in and the Pi Testnet payment button; leave it empty to keep both hidden. |
| `PI_SANDBOX` | no | `true` runs the Pi SDK in sandbox mode (sandbox.minepi.com). Default `false`. |
| `PI_PAYMENT_AMOUNT` | no | Pi amount charged by the Testnet payment button. Default `0.01`. |
| `LOCAL_DB_PORT` | no | used only by `scripts/local-db.mjs` on your own machine |

Vercel settings: framework Next.js, build command `npm run vercel-build` (already in package.json, it runs `prisma generate && prisma migrate deploy && next build`), install command `npm install`. `postinstall` runs `prisma generate` as well.

After the first deploy, open `https://<your-app>.vercel.app/api/seed?token=<SEED_TOKEN>` once in a browser to fill the demo data. It refuses to run if the database already has users, so it cannot wipe anything. Then remove `SEED_TOKEN` and redeploy if you want the endpoint to stop accepting calls.

Free-tier limits worth knowing: the filesystem is read-only, so seller image uploads fail there (seeded images are in the repo and work). Use a storage bucket later; only `src/lib/uploads.ts` changes. Free Postgres providers pause or expire idle databases, so a demo can sleep.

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
- Products: create/edit with images (uploaded to `public/uploads`), sizes and colours, retail price, wholesale price, minimum quantity, stock; hide a product that already appears in orders.
- Seller orders: item breakdown, subtotal, commission, net; mark delivered or cancel before delivery.

**Customer**
- Browse, search, filter, product page with size/colour selection.
- Cart with the wholesale rule applied, checkout with address and phone, order history.

**Public pages**
- `/privacy` and `/terms` in Arabic, with English versions at `/privacy/en` and `/terms/en`; linked from the footer and open without signing in. Text in square brackets is a placeholder the operator must fill in.

## 7. Data model (Prisma, PostgreSQL)

`users` · `sessions` · `seller_profiles` · `categories` · `products` · `product_images` · `product_variants` (size + colour, display only) · `orders` · `seller_orders` · `order_items` · `settings`

## 8. Assumptions made

1. Stock is per product, not per size/colour. Ordering decrements product stock; cancelling puts it back.
2. Currency is EGP and stored per order; no conversion logic.
3. Cash on delivery is the only checkout option. The Pi Testnet payment lives on the order page, is a separate test payment, and changes neither prices nor currency.
4. No guest checkout — an account is required.
5. Sizes and colours are display-only variants, defined by the seller as combinations; stock is not tracked per variant.
6. Email + password auth only (passwords hashed with scrypt, sessions in the database, httpOnly cookie).
7. Images are stored on local disk under `public/uploads`; swapping in object storage later only changes `src/lib/uploads.ts`.
8. A seller can mark their own seller order delivered or cancel it before delivery; the admin can change the whole order's status.
9. Product names carry Arabic and English fields so the language toggle reads naturally.
10. Deleting a product that already appears in an order hides it instead, to keep order history intact.

## 9. Not built (out of MVP scope)

Online payments beyond the Pi Testnet flow, shipping providers, per-variant stock, product reviews, coupons, notifications, seller payout ledger, cancellation after delivery, multi-currency.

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

## 11. Pi Network (Testnet)

The app runs as a Pi app: Pi sign-in plus one Testnet payment flow. Both are off unless `PI_API_KEY` is set.

**Sign in with Pi.** The login and register pages load the Pi SDK (`https://sdk.minepi.com/pi-sdk.js`), call `Pi.init()` then `Pi.authenticate(['username', 'payments'])`, and post the access token to `POST /api/pi/auth`. That route verifies the token against `GET https://api.minepi.com/v2/me` with the app's API key, finds or creates the local user by Pi uid, and opens the same session cookie email/password login uses. The client-side Pi user object is never trusted. Pi accounts get a synthetic address (`pi-<uid>@pi.invalid`) and a password hash that can never match, so email/password login is unaffected.

**Testnet payment on an order.** After placing an order, the order page shows a "Pay with Pi (Testnet)" button for the customer, the order is unpaid, not cancelled and not delivered. It calls `Pi.createPayment({ amount, memo, metadata: { orderId } })`, and the server does the two calls Pi requires:

- `POST /api/pi/payments/approve` checks the payment with `GET /payments/{id}` (order id in metadata, Pi uid, direction, amount), then calls `POST /payments/{id}/approve`.
- `POST /api/pi/payments/complete` calls `POST /payments/{id}/complete` with the txid, and marks the order paid (`paid_at`, `payment_method = 'pi'`, `pi_payment_id`, `pi_txid`) only when Pi reports the payment complete and the transaction verified.
- `POST /api/pi/payments/incomplete` finishes a payment the SDK reports as incomplete (approve and complete), then marks the order paid if it verifies.

Amount, memo and metadata are the only things the Pi payment carries. Order totals, currency (EGP), the wholesale rule and the commission rule are untouched; the Pi payment is a separate Testnet test charge (`PI_PAYMENT_AMOUNT`, default 0.01 π) and does not change `order.total`.

The API key stays server-side: it is read from `process.env.PI_API_KEY`, sent only to `api.minepi.com` as the `Key` header, and never logged, returned in a response or shipped to the browser.

A Pi app is opened inside a cross-origin iframe on `<app>.pinet.com`, so the session, cart and language cookies are set with `SameSite=None; Secure; Partitioned` (`src/lib/cookies.ts`). With `SameSite=Lax` the browser dropped them in that embedding: the cart looked empty right after adding to it, and sign-in did not stick.


## 12. Pi-only mode (the Mainnet app)

`PI_ONLY_MODE=true` turns the same codebase into the storefront for the Mainnet app: Pi sign-in only, prices in Pi, Pi payment only. Leave it unset and the Testnet app behaves exactly as before.

| Variable | What it does |
| --- | --- |
| `PI_ONLY_MODE` | `true` = Pi-only storefront. Unset for the Testnet app. |
| `PI_RATE_EGP_PER_PI` | The single conversion: how many EGP one Pi is worth. Current approved rate `3.40`, reviewed weekly. Falls back to 3.40 in `src/lib/pi-mode.ts` if unset. |
| `PI_ADMIN_UIDS`, `PI_SELLER_UIDS` | Comma separated Pi uids that get the admin / seller role on sign-in. Everyone else is a customer. The allowlists are re-checked on every sign-in, so removing a uid takes the role away. |

What changes in this mode:

- `/login` shows only "Sign in with Pi"; `/register` redirects to `/login`. There is no email/password path.
- Every price is the EGP price converted at the rate, rounded to **one decimal**, so the number on the page is exactly the number the wallet asks for (1,150 EGP at 3.40 = 338.2 Pi).
- Checkout has no cash on delivery. The order is created as a Pi payment, and the order page charges the amount snapshotted on it (`orders.pi_amount`, `orders.pi_rate`), so a later rate change never moves an existing order.
- No EGP is shown anywhere.

Tests: `npm run e2e:pi-only` covers this mode; the normal `npm run e2e` covers the Testnet app.

Deploying it: a separate Vercel project on the `pi-only-mainnet` branch with its own database, `PI_ONLY_MODE=true`, `PI_API_KEY`, `PI_RATE_EGP_PER_PI`, and the uid allowlists. Its own validation key has to be deployed for the new app in the portal.
