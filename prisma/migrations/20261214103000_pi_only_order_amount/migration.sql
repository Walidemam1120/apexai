-- Pi-only storefront: the charged Pi amount and the EGP->Pi rate used, snapshotted per order.

ALTER TABLE "orders" ADD COLUMN "pi_amount" DECIMAL(20,7);
ALTER TABLE "orders" ADD COLUMN "pi_rate" DECIMAL(20,7);
