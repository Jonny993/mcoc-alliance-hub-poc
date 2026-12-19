ALTER TABLE "season_globals" ALTER COLUMN "tag" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "season_globals" ADD COLUMN "champion_ids" integer[] DEFAULT '{}'::integer[] NOT NULL;