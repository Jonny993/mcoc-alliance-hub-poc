CREATE TYPE "public"."global_side" AS ENUM('attack', 'defense');--> statement-breakpoint
CREATE TYPE "public"."season_kind" AS ENUM('season', 'off_season');--> statement-breakpoint
CREATE TABLE "season_defenders" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "season_defenders_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season_id" integer NOT NULL,
	"battlegroup" smallint NOT NULL,
	"node" smallint NOT NULL,
	"member_id" integer NOT NULL,
	"champion_id" integer NOT NULL,
	"stars" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "season_defenders_battlegroup_range" CHECK ("season_defenders"."battlegroup" between 1 and 3),
	CONSTRAINT "season_defenders_node_range" CHECK ("season_defenders"."node" between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "season_globals" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "season_globals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season_id" integer NOT NULL,
	"side" "global_side" NOT NULL,
	"name" text NOT NULL,
	"tag" text NOT NULL,
	"lines" text[] DEFAULT '{}'::text[] NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seasons" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "seasons_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"alliance_id" integer NOT NULL,
	"number" integer NOT NULL,
	"kind" "season_kind" DEFAULT 'season' NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"planned_wars" smallint DEFAULT 12 NOT NULL,
	"current_tier" smallint DEFAULT 1 NOT NULL,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seasons_tier_range" CHECK ("seasons"."current_tier" between 1 and 3),
	CONSTRAINT "seasons_planned_wars_range" CHECK ("seasons"."planned_wars" between 1 and 60)
);
--> statement-breakpoint
ALTER TABLE "season_defenders" ADD CONSTRAINT "season_defenders_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_defenders" ADD CONSTRAINT "season_defenders_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_defenders" ADD CONSTRAINT "season_defenders_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season_globals" ADD CONSTRAINT "season_globals_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seasons" ADD CONSTRAINT "seasons_alliance_id_alliances_id_fk" FOREIGN KEY ("alliance_id") REFERENCES "public"."alliances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "season_defenders_node_unique" ON "season_defenders" USING btree ("season_id","battlegroup","node");--> statement-breakpoint
CREATE INDEX "season_defenders_member_idx" ON "season_defenders" USING btree ("season_id","member_id");--> statement-breakpoint
CREATE UNIQUE INDEX "season_globals_unique" ON "season_globals" USING btree ("season_id","side");--> statement-breakpoint
CREATE UNIQUE INDEX "seasons_unique" ON "seasons" USING btree ("alliance_id","number","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "seasons_one_open" ON "seasons" USING btree ("alliance_id") WHERE "seasons"."closed_at" is null;--> statement-breakpoint
CREATE INDEX "seasons_alliance_idx" ON "seasons" USING btree ("alliance_id");