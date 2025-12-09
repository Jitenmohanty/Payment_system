ALTER TABLE "organisation_billing" ADD COLUMN "stripe_customer_id" varchar(255);--> statement-breakpoint
ALTER TABLE "organisation_billing" ADD COLUMN "stripe_subscription_id" varchar(255);--> statement-breakpoint
ALTER TABLE "organisation_billing" ADD COLUMN "recurring_status" varchar(50) DEFAULT 'inactive';