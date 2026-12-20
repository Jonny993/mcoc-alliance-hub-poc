CREATE TABLE "season_tier_settings" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "season_tier_settings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season_id" integer NOT NULL,
	"tier" smallint NOT NULL,
	"fixed_ban_ids" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"immune_ids" integer[] DEFAULT '{}'::integer[] NOT NULL,
	CONSTRAINT "season_tier_settings_tier_range" CHECK ("season_tier_settings"."tier" between 1 and 3)
);
--> statement-breakpoint
CREATE TABLE "war_nodes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "war_nodes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"war_id" integer NOT NULL,
	"battlegroup" smallint NOT NULL,
	"node" smallint NOT NULL,
	"defender_champion_id" integer,
	"attacker_member_id" integer,
	"attacker_champion_id" integer,
	"attacker_stars" smallint,
	"strategy" text DEFAULT '' NOT NULL,
	"video_url" text DEFAULT '' NOT NULL,
	"deaths" smallint,
	"bonuses_lost" boolean DEFAULT false NOT NULL,
	CONSTRAINT "war_nodes_battlegroup_range" CHECK ("war_nodes"."battlegroup" between 1 and 3),
	CONSTRAINT "war_nodes_node_range" CHECK ("war_nodes"."node" between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "wars" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "wars_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season_id" integer NOT NULL,
	"number" smallint NOT NULL,
	"tier" smallint NOT NULL,
	"opponent" text DEFAULT '' NOT NULL,
	"banned_ids" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wars_tier_range" CHECK ("wars"."tier" between 1 and 3),
	CONSTRAINT "wars_bans_limit" CHECK (cardinality("wars"."banned_ids") <= 5)
);
--> statement-breakpoint
ALTER TABLE "seasons" ADD COLUMN "attackers_per_member" smallint DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "season_tier_settings" ADD CONSTRAINT "season_tier_settings_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_nodes" ADD CONSTRAINT "war_nodes_war_id_wars_id_fk" FOREIGN KEY ("war_id") REFERENCES "public"."wars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_nodes" ADD CONSTRAINT "war_nodes_defender_champion_id_champions_id_fk" FOREIGN KEY ("defender_champion_id") REFERENCES "public"."champions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_nodes" ADD CONSTRAINT "war_nodes_attacker_member_id_alliance_members_id_fk" FOREIGN KEY ("attacker_member_id") REFERENCES "public"."alliance_members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_nodes" ADD CONSTRAINT "war_nodes_attacker_champion_id_champions_id_fk" FOREIGN KEY ("attacker_champion_id") REFERENCES "public"."champions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wars" ADD CONSTRAINT "wars_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "season_tier_settings_unique" ON "season_tier_settings" USING btree ("season_id","tier");--> statement-breakpoint
CREATE UNIQUE INDEX "war_nodes_unique" ON "war_nodes" USING btree ("war_id","battlegroup","node");--> statement-breakpoint
CREATE INDEX "war_nodes_attacker_idx" ON "war_nodes" USING btree ("war_id","attacker_member_id");--> statement-breakpoint
CREATE UNIQUE INDEX "wars_season_number_unique" ON "wars" USING btree ("season_id","number");--> statement-breakpoint
ALTER TABLE "seasons" ADD CONSTRAINT "seasons_attackers_range" CHECK ("seasons"."attackers_per_member" between 1 and 5);