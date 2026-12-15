-- Merchant marketplace, phase 1: a merchant registers inside the app, submits
-- products, and an admin publishes each one. Money stays where it was.

-- CreateEnum
CREATE TYPE "MerchantProductApproval" AS ENUM ('pending', 'approved', 'rejected');

-- AlterTable
ALTER TABLE "seller_profiles"
  ADD COLUMN "marketplace" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "description" TEXT,
  ADD COLUMN "contact_phone" TEXT,
  ADD COLUMN "governorate" TEXT,
  ADD COLUMN "commission_rate" DECIMAL(5,2);

-- AlterTable
ALTER TABLE "products"
  ADD COLUMN "approval" "MerchantProductApproval" NOT NULL DEFAULT 'approved',
  ADD COLUMN "commission_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN "review_note" TEXT,
  ADD COLUMN "reviewed_at" TIMESTAMP(3),
  ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "product_images"
  ADD COLUMN "mime_type" TEXT,
  ADD COLUMN "data" BYTEA;

-- CreateIndex
CREATE INDEX "products_approval_idx" ON "products"("approval");
