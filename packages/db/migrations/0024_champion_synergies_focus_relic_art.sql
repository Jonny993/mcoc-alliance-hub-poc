CREATE TABLE "champion_synergies" (
	"champion_id" integer NOT NULL,
	"source_id" integer NOT NULL,
	"position" smallint NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"partners" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "champion_synergies_champion_id_source_id_position_pk" PRIMARY KEY("champion_id","source_id","position")
);
--> statement-breakpoint
ALTER TABLE "champion_stats" ADD COLUMN "focus_attack" text;--> statement-breakpoint
ALTER TABLE "champion_stats" ADD COLUMN "focus_defense" text;--> statement-breakpoint
ALTER TABLE "relics" ADD COLUMN "image" text;--> statement-breakpoint
ALTER TABLE "champion_synergies" ADD CONSTRAINT "champion_synergies_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;