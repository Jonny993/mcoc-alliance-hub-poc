CREATE TABLE "war_bans" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "war_bans_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"war_id" integer NOT NULL,
	"champion_id" integer NOT NULL,
	"fixed" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "war_defenders" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "war_defenders_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"war_id" integer NOT NULL,
	"battlegroup" smallint NOT NULL,
	"node" smallint NOT NULL,
	"member_id" integer NOT NULL,
	"champion_id" integer NOT NULL,
	"stars" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "war_defenders_battlegroup_range" CHECK ("war_defenders"."battlegroup" between 1 and 3),
	CONSTRAINT "war_defenders_node_range" CHECK ("war_defenders"."node" between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "wars" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "wars_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"alliance_id" integer NOT NULL,
	"tier" smallint NOT NULL,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wars_tier_range" CHECK ("wars"."tier" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "war_bans" ADD CONSTRAINT "war_bans_war_id_wars_id_fk" FOREIGN KEY ("war_id") REFERENCES "public"."wars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_bans" ADD CONSTRAINT "war_bans_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_defenders" ADD CONSTRAINT "war_defenders_war_id_wars_id_fk" FOREIGN KEY ("war_id") REFERENCES "public"."wars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_defenders" ADD CONSTRAINT "war_defenders_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_defenders" ADD CONSTRAINT "war_defenders_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wars" ADD CONSTRAINT "wars_alliance_id_alliances_id_fk" FOREIGN KEY ("alliance_id") REFERENCES "public"."alliances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "war_bans_unique" ON "war_bans" USING btree ("war_id","champion_id");--> statement-breakpoint
CREATE UNIQUE INDEX "war_defenders_node_unique" ON "war_defenders" USING btree ("war_id","battlegroup","node");--> statement-breakpoint
CREATE INDEX "war_defenders_member_idx" ON "war_defenders" USING btree ("war_id","member_id");--> statement-breakpoint
CREATE INDEX "wars_alliance_idx" ON "wars" USING btree ("alliance_id");