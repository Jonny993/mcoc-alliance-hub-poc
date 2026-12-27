ALTER TABLE "relics" ADD COLUMN IF NOT EXISTS "release_date" date;--> statement-breakpoint
ALTER TABLE "relics" ADD COLUMN IF NOT EXISTS "prestige" jsonb DEFAULT '[]'::jsonb NOT NULL;