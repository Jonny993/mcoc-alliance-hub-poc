CREATE TYPE "public"."period_source" AS ENUM('kabam', 'estimated', 'manual');--> statement-breakpoint
CREATE TABLE "game_globals" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "game_globals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"period_id" integer NOT NULL,
	"side" "global_side" NOT NULL,
	"name" text NOT NULL,
	"tag" text DEFAULT '' NOT NULL,
	"champion_ids" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"lines" text[] DEFAULT '{}'::text[] NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_periods" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "game_periods_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"number" integer NOT NULL,
	"kind" "season_kind" NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"attackers_per_member" smallint DEFAULT 3 NOT NULL,
	"source" "period_source" DEFAULT 'manual' NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	CONSTRAINT "game_periods_attackers_range" CHECK ("game_periods"."attackers_per_member" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "game_tier_settings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "game_tier_settings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"period_id" integer NOT NULL,
	"tier" smallint NOT NULL,
	"fixed_ban_ids" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"immune_ids" integer[] DEFAULT '{}'::integer[] NOT NULL,
	CONSTRAINT "game_tier_settings_tier_range" CHECK ("game_tier_settings"."tier" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "alliances" ADD COLUMN "plays_season" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "alliances" ADD COLUMN "plays_off_season" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "seasons" ADD COLUMN "auto_war_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "wars" ADD COLUMN "matchmaking_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "wars" ADD COLUMN "attack_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "wars" ADD COLUMN "attack_ends_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "game_globals" ADD CONSTRAINT "game_globals_period_id_game_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."game_periods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_tier_settings" ADD CONSTRAINT "game_tier_settings_period_id_game_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."game_periods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "game_globals_unique" ON "game_globals" USING btree ("period_id","side");--> statement-breakpoint
CREATE UNIQUE INDEX "game_periods_unique" ON "game_periods" USING btree ("number","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "game_tier_settings_unique" ON "game_tier_settings" USING btree ("period_id","tier");--> statement-breakpoint
-- The periods Kabam had announced when this was written; the daily sync adds the next ones.
INSERT INTO "game_periods" ("number", "kind", "starts_on", "ends_on", "source", "source_url") VALUES
	(71, 'season', '2026-11-18', '2026-12-16', 'kabam', 'https://playcontestofchampions.com/news/alliance-war-season-71/'),
	(71, 'off_season', '2026-12-16', '2027-01-08', 'kabam', 'https://playcontestofchampions.com/news/alliance-war-season-72/'),
	(72, 'season', '2027-01-08', '2027-02-03', 'kabam', 'https://playcontestofchampions.com/news/alliance-war-season-72/')
ON CONFLICT ("number", "kind") DO NOTHING;--> statement-breakpoint
-- Seasons already played, without dates, so their globals and bans have a place.
INSERT INTO "game_periods" ("number", "kind")
SELECT DISTINCT "number", "kind" FROM "seasons"
ON CONFLICT ("number", "kind") DO NOTHING;--> statement-breakpoint
-- What was typed per alliance becomes shared: the newest season that has it wins.
INSERT INTO "game_globals" ("period_id", "side", "name", "tag", "champion_ids", "lines")
SELECT DISTINCT ON (p."id", g."side") p."id", g."side", g."name", g."tag", g."champion_ids", g."lines"
FROM "season_globals" g
JOIN "seasons" s ON s."id" = g."season_id"
JOIN "game_periods" p ON p."number" = s."number" AND p."kind" = s."kind"
ORDER BY p."id", g."side", s."id" DESC
ON CONFLICT ("period_id", "side") DO NOTHING;--> statement-breakpoint
INSERT INTO "game_tier_settings" ("period_id", "tier", "fixed_ban_ids", "immune_ids")
SELECT DISTINCT ON (p."id", t."tier") p."id", t."tier", t."fixed_ban_ids", t."immune_ids"
FROM "season_tier_settings" t
JOIN "seasons" s ON s."id" = t."season_id"
JOIN "game_periods" p ON p."number" = s."number" AND p."kind" = s."kind"
ORDER BY p."id", t."tier", s."id" DESC
ON CONFLICT ("period_id", "tier") DO NOTHING;--> statement-breakpoint
-- A period that has nothing of its own yet starts with a copy of the one before it.
INSERT INTO "game_globals" ("period_id", "side", "name", "tag", "champion_ids", "lines")
SELECT p."id", g."side", g."name", g."tag", g."champion_ids", g."lines"
FROM "game_periods" p
CROSS JOIN LATERAL (
	SELECT o."id" FROM "game_periods" o
	WHERE EXISTS (SELECT 1 FROM "game_globals" x WHERE x."period_id" = o."id")
		AND (o."number" * 2 + (o."kind" = 'off_season')::int) < (p."number" * 2 + (p."kind" = 'off_season')::int)
	ORDER BY o."number" DESC, o."kind" DESC LIMIT 1
) previous
JOIN "game_globals" g ON g."period_id" = previous."id"
WHERE p."starts_on" IS NOT NULL
ON CONFLICT ("period_id", "side") DO NOTHING;--> statement-breakpoint
INSERT INTO "game_tier_settings" ("period_id", "tier", "fixed_ban_ids", "immune_ids")
SELECT p."id", t."tier", t."fixed_ban_ids", t."immune_ids"
FROM "game_periods" p
CROSS JOIN LATERAL (
	SELECT o."id" FROM "game_periods" o
	WHERE EXISTS (SELECT 1 FROM "game_tier_settings" x WHERE x."period_id" = o."id")
		AND (o."number" * 2 + (o."kind" = 'off_season')::int) < (p."number" * 2 + (p."kind" = 'off_season')::int)
	ORDER BY o."number" DESC, o."kind" DESC LIMIT 1
) previous
JOIN "game_tier_settings" t ON t."period_id" = previous."id"
WHERE p."starts_on" IS NOT NULL
ON CONFLICT ("period_id", "tier") DO NOTHING;
