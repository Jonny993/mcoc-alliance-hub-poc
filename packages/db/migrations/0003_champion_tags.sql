ALTER TABLE "champions" ADD COLUMN "tags" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "champions" ADD COLUMN "abilities" text[] DEFAULT '{}'::text[] NOT NULL;