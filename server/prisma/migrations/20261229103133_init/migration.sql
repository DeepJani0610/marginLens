-- CreateEnum
CREATE TYPE "Metal" AS ENUM ('GOLD', 'SILVER');

-- CreateEnum
CREATE TYPE "Purity" AS ENUM ('K18', 'K22', 'K24', 'S925');

-- CreateTable
CREATE TABLE "businesses" (
    "id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "import_duty_pct" DECIMAL(5,2) NOT NULL DEFAULT 15,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "metal" "Metal" NOT NULL,
    "purity" "Purity" NOT NULL,
    "weight_grams" DECIMAL(10,3) NOT NULL,
    "purchase_cost" DECIMAL(14,2) NOT NULL,
    "making_charges" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "additional_costs" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "selling_price" DECIMAL(14,2) NOT NULL,
    "min_margin_pct" DECIMAL(5,2) NOT NULL,
    "target_margin_pct" DECIMAL(5,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metal_price_snapshots" (
    "id" UUID NOT NULL,
    "metal" "Metal" NOT NULL,
    "inr_per_gram" DECIMAL(14,4) NOT NULL,
    "source" VARCHAR(60) NOT NULL,
    "is_mock" BOOLEAN NOT NULL DEFAULT false,
    "priced_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "metal_price_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_forecasts" (
    "id" UUID NOT NULL,
    "metal" "Metal" NOT NULL,
    "horizon_days" INTEGER NOT NULL,
    "base_price" DECIMAL(14,4) NOT NULL,
    "estimate" DECIMAL(14,4) NOT NULL,
    "low" DECIMAL(14,4) NOT NULL,
    "high" DECIMAL(14,4) NOT NULL,
    "method" VARCHAR(60) NOT NULL,
    "is_mock" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_forecasts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_history" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "old_selling_price" DECIMAL(14,2),
    "new_selling_price" DECIMAL(14,2) NOT NULL,
    "metal_rate" DECIMAL(14,4),
    "margin_pct" DECIMAL(9,2),
    "changed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pricing_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_business_id_idx" ON "users"("business_id");

-- CreateIndex
CREATE INDEX "products_business_id_metal_idx" ON "products"("business_id", "metal");

-- CreateIndex
CREATE UNIQUE INDEX "products_id_business_id_key" ON "products"("id", "business_id");

-- CreateIndex
CREATE INDEX "metal_price_snapshots_metal_priced_at_idx" ON "metal_price_snapshots"("metal", "priced_at");

-- CreateIndex
CREATE UNIQUE INDEX "metal_price_snapshots_metal_source_priced_at_key" ON "metal_price_snapshots"("metal", "source", "priced_at");

-- CreateIndex
CREATE INDEX "price_forecasts_metal_horizon_days_created_at_idx" ON "price_forecasts"("metal", "horizon_days", "created_at");

-- CreateIndex
CREATE INDEX "pricing_history_business_id_product_id_changed_at_idx" ON "pricing_history"("business_id", "product_id", "changed_at");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pricing_history" ADD CONSTRAINT "pricing_history_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pricing_history" ADD CONSTRAINT "pricing_history_product_id_business_id_fkey" FOREIGN KEY ("product_id", "business_id") REFERENCES "products"("id", "business_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Data rules Prisma's schema cannot express
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_import_duty_check" CHECK ("import_duty_pct" BETWEEN 0 AND 100);

ALTER TABLE "products"
    ADD CONSTRAINT "products_metal_purity_check" CHECK (("metal" = 'GOLD' AND "purity" IN ('K18', 'K22', 'K24')) OR ("metal" = 'SILVER' AND "purity" = 'S925')),
    ADD CONSTRAINT "products_amounts_check" CHECK ("weight_grams" > 0 AND "selling_price" > 0 AND "purchase_cost" >= 0 AND "making_charges" >= 0 AND "additional_costs" >= 0),
    ADD CONSTRAINT "products_margins_check" CHECK ("min_margin_pct" >= 0 AND "target_margin_pct" >= "min_margin_pct" AND "target_margin_pct" < 100);

ALTER TABLE "metal_price_snapshots" ADD CONSTRAINT "metal_price_snapshots_price_check" CHECK ("inr_per_gram" > 0);

ALTER TABLE "price_forecasts" ADD CONSTRAINT "price_forecasts_range_check" CHECK ("horizon_days" > 0 AND "low" > 0 AND "low" <= "estimate" AND "estimate" <= "high");
