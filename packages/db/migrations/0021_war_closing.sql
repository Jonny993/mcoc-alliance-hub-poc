CREATE TABLE "war_players" (
	"war_id" integer NOT NULL,
	"member_id" integer NOT NULL,
	"battlegroup" smallint NOT NULL,
	CONSTRAINT "war_players_war_id_member_id_pk" PRIMARY KEY("war_id","member_id"),
	CONSTRAINT "war_players_battlegroup_range" CHECK ("war_players"."battlegroup" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "wars" ADD COLUMN "reopened_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "war_players" ADD CONSTRAINT "war_players_war_id_wars_id_fk" FOREIGN KEY ("war_id") REFERENCES "public"."wars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_players" ADD CONSTRAINT "war_players_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Who was where in the wars that already exist. Only the new table is written.
-- A player with fights was in the battlegroup of those fights, even if they moved since.
INSERT INTO "war_players" ("war_id", "member_id", "battlegroup")
SELECT DISTINCT ON ("war_id", "attacker_member_id") "war_id", "attacker_member_id", "battlegroup"
FROM "war_nodes"
WHERE "attacker_member_id" IS NOT NULL
GROUP BY "war_id", "attacker_member_id", "battlegroup"
ORDER BY "war_id", "attacker_member_id", count(*) DESC, "battlegroup";--> statement-breakpoint
-- Everybody else is taken where they are today, the best there is: the members of the alliance, so
-- that a reopened war can still be completed, and whoever had a team in the war.
INSERT INTO "war_players" ("war_id", "member_id", "battlegroup")
SELECT w."id", m."id", m."battlegroup"
FROM "wars" w
JOIN "seasons" s ON s."id" = w."season_id"
JOIN "alliance_members" m ON m."alliance_id" = s."alliance_id"
WHERE m."disabled_at" IS NULL OR EXISTS (
  SELECT 1 FROM "war_team_champions" t WHERE t."war_id" = w."id" AND t."member_id" = m."id"
)
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Adds the active members of an alliance (or one of them) to its war in progress, the latest war of
-- the open season. A player already in it keeps their battlegroup.
CREATE FUNCTION "join_war_in_progress"("of_alliance" integer, "only_member" integer DEFAULT NULL)
RETURNS void LANGUAGE sql AS $$
  INSERT INTO "war_players" ("war_id", "member_id", "battlegroup")
  SELECT w."id", m."id", m."battlegroup"
  FROM "alliance_members" m
  CROSS JOIN (
    SELECT "wars"."id" FROM "wars"
    JOIN "seasons" ON "seasons"."id" = "wars"."season_id"
    WHERE "seasons"."alliance_id" = "of_alliance" AND "seasons"."closed_at" IS NULL
    ORDER BY "wars"."number" DESC
    LIMIT 1
  ) w
  WHERE m."alliance_id" = "of_alliance" AND m."disabled_at" IS NULL
    AND ("only_member" IS NULL OR m."id" = "only_member")
  ON CONFLICT DO NOTHING
$$;--> statement-breakpoint
-- Opening a war records who is where.
CREATE FUNCTION "war_players_on_war_opened"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "war_players" ("war_id", "member_id", "battlegroup")
  SELECT NEW."id", m."id", m."battlegroup"
  FROM "seasons" s
  JOIN "alliance_members" m ON m."alliance_id" = s."alliance_id"
  WHERE s."id" = NEW."season_id" AND m."disabled_at" IS NULL;
  RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "wars_record_players" AFTER INSERT ON "wars"
FOR EACH ROW EXECUTE FUNCTION "war_players_on_war_opened"();--> statement-breakpoint
-- Joining, or coming back, while a war is in progress.
CREATE FUNCTION "war_players_on_member_joined"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM "join_war_in_progress"(NEW."alliance_id", NEW."id");
  RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "alliance_members_join_war" AFTER INSERT OR UPDATE OF "disabled_at" ON "alliance_members"
FOR EACH ROW WHEN (NEW."disabled_at" IS NULL) EXECUTE FUNCTION "war_players_on_member_joined"();--> statement-breakpoint
-- Deleting a war or a season can put an earlier war back in progress: whoever joined since is added.
CREATE FUNCTION "war_players_on_war_deleted"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM "join_war_in_progress"("alliance_id") FROM "seasons" WHERE "id" = OLD."season_id";
  RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "wars_restore_players" AFTER DELETE ON "wars"
FOR EACH ROW EXECUTE FUNCTION "war_players_on_war_deleted"();--> statement-breakpoint
CREATE FUNCTION "war_players_on_season_reopened"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM "join_war_in_progress"(NEW."alliance_id");
  RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER "seasons_restore_war_players" AFTER UPDATE OF "closed_at" ON "seasons"
FOR EACH ROW WHEN (NEW."closed_at" IS NULL) EXECUTE FUNCTION "war_players_on_season_reopened"();
