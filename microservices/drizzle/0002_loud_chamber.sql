ALTER TABLE "organisation_billing" ALTER COLUMN "payment_mode" SET DEFAULT 'prepaid';--> statement-breakpoint
ALTER TABLE "organisation_billing" ADD COLUMN "minimum_balance" numeric(10, 2) DEFAULT '0.00';--> statement-breakpoint
ALTER TABLE "organisation_billing" DROP COLUMN IF EXISTS "stripe_customer_id";