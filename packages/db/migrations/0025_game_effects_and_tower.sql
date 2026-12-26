CREATE TABLE "game_effects" (
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"icon" text NOT NULL,
	"description" text,
	CONSTRAINT "game_effects_kind_name_pk" PRIMARY KEY("kind","name")
);
--> statement-breakpoint
ALTER TABLE "champion_stats" ADD COLUMN "tower" smallint;