CREATE TYPE "public"."champion_class" AS ENUM('cosmic', 'tech', 'mutant', 'skill', 'science', 'mystic');--> statement-breakpoint
CREATE TABLE "champions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "champions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"champion_class" "champion_class" NOT NULL,
	"max_rarity" smallint,
	"source" text NOT NULL,
	"source_id" text NOT NULL,
	"source_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "champions_max_rarity_range" CHECK ("champions"."max_rarity" between 1 and 7)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "champions_slug_unique" ON "champions" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "champions_source_unique" ON "champions" USING btree ("source","source_id");