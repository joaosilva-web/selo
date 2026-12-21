ALTER TABLE "merchants" ADD COLUMN "page_title" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "page_description" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "cover_url" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "rules" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "instagram" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "whatsapp" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "text_color" text DEFAULT 'auto' NOT NULL;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "logo_style" text DEFAULT 'circle' NOT NULL;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "require_phone" boolean DEFAULT false NOT NULL;