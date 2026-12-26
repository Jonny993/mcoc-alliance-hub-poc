CREATE TABLE "champion_relics" (
	"champion_id" integer NOT NULL,
	"relic_id" integer NOT NULL,
	"position" smallint NOT NULL,
	"picks" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "champion_relics_champion_id_relic_id_pk" PRIMARY KEY("champion_id","relic_id")
);
--> statement-breakpoint
CREATE TABLE "champion_stats" (
	"champion_id" integer PRIMARY KEY NOT NULL,
	"attack" integer DEFAULT 0 NOT NULL,
	"health" integer DEFAULT 0 NOT NULL,
	"crit_rate" integer DEFAULT 0 NOT NULL,
	"crit_damage" integer DEFAULT 0 NOT NULL,
	"armor" integer DEFAULT 0 NOT NULL,
	"block" integer DEFAULT 0 NOT NULL,
	"crit_resist" integer DEFAULT 0 NOT NULL,
	"physical_resist" integer DEFAULT 0 NOT NULL,
	"energy_resist" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "relics" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "relics_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"source_id" integer NOT NULL,
	"name" text NOT NULL,
	"relic_type" text NOT NULL,
	"champion_class" "champion_class",
	"striker" text,
	"innate" jsonb,
	"abilities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"attributes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rarities" smallint[] DEFAULT '{}'::smallint[] NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "champion_relics" ADD CONSTRAINT "champion_relics_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "champion_relics" ADD CONSTRAINT "champion_relics_relic_id_relics_id_fk" FOREIGN KEY ("relic_id") REFERENCES "public"."relics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "champion_stats" ADD CONSTRAINT "champion_stats_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "relics_source_unique" ON "relics" USING btree ("source_id");