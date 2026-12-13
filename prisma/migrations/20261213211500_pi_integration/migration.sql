-- Pi Network integration: app-scoped Pi user id on users, payment record on orders.

ALTER TABLE "users" ADD COLUMN "pi_uid" TEXT;
CREATE UNIQUE INDEX "users_pi_uid_key" ON "users"("pi_uid");

ALTER TABLE "orders" ADD COLUMN "paid_at" TIMESTAMP(3);
ALTER TABLE "orders" ADD COLUMN "pi_payment_id" TEXT;
ALTER TABLE "orders" ADD COLUMN "pi_txid" TEXT;
CREATE UNIQUE INDEX "orders_pi_payment_id_key" ON "orders"("pi_payment_id");
