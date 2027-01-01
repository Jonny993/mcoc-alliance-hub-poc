CREATE TABLE "fight_videos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "fight_videos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"alliance_id" integer NOT NULL,
	"youtube_id" text NOT NULL,
	"start_seconds" integer DEFAULT 0 NOT NULL,
	"defender_champion_id" integer NOT NULL,
	"attacker_champion_id" integer NOT NULL,
	"node" smallint NOT NULL,
	"season_number" integer NOT NULL,
	"tier" smallint,
	"description" text DEFAULT '' NOT NULL,
	"war_id" integer,
	"added_by_user_id" text,
	"added_by_name" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fight_videos_node_range" CHECK ("fight_videos"."node" between 1 and 50),
	CONSTRAINT "fight_videos_tier_range" CHECK ("fight_videos"."tier" is null or "fight_videos"."tier" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "fight_videos" ADD CONSTRAINT "fight_videos_alliance_id_alliances_id_fk" FOREIGN KEY ("alliance_id") REFERENCES "public"."alliances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fight_videos" ADD CONSTRAINT "fight_videos_defender_champion_id_champions_id_fk" FOREIGN KEY ("defender_champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fight_videos" ADD CONSTRAINT "fight_videos_attacker_champion_id_champions_id_fk" FOREIGN KEY ("attacker_champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fight_videos" ADD CONSTRAINT "fight_videos_war_id_wars_id_fk" FOREIGN KEY ("war_id") REFERENCES "public"."wars"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fight_videos" ADD CONSTRAINT "fight_videos_added_by_user_id_users_id_fk" FOREIGN KEY ("added_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fight_videos_alliance_defender_idx" ON "fight_videos" USING btree ("alliance_id","defender_champion_id");--> statement-breakpoint
-- The link each war node used to hold becomes a video, where the node has both its defender and its
-- attacker and the link is a YouTube one.
INSERT INTO "fight_videos" ("alliance_id", "youtube_id", "start_seconds", "defender_champion_id", "attacker_champion_id", "node", "season_number", "tier", "description", "war_id")
SELECT s."alliance_id",
  substring(n."video_url" from '(?:youtu\.be/|youtube\.com/(?:watch\?(?:[^#]*&)?v=|embed/|shorts/|live/))([A-Za-z0-9_-]{11})'),
  0, n."defender_champion_id", n."attacker_champion_id", n."node", s."number", w."tier", n."strategy", w."id"
FROM "war_nodes" n
JOIN "wars" w ON w."id" = n."war_id"
JOIN "seasons" s ON s."id" = w."season_id"
WHERE n."defender_champion_id" IS NOT NULL AND n."attacker_champion_id" IS NOT NULL
  AND n."video_url" ~ '(youtu\.be/|youtube\.com/(watch\?|embed/|shorts/|live/))';
