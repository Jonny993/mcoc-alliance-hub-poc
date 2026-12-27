-- Safe to run again: an earlier version of this migration was numbered 0034.
ALTER TABLE "alliances" ADD COLUMN IF NOT EXISTS "archived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "alliances" ADD COLUMN IF NOT EXISTS "archived_by" text;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'alliances_archived_by_users_id_fk') THEN
    ALTER TABLE "alliances" ADD CONSTRAINT "alliances_archived_by_users_id_fk" FOREIGN KEY ("archived_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
