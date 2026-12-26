-- Safe to run twice: an earlier test build of this change may already have created the tables.
CREATE TABLE IF NOT EXISTS "champion_prestige" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "champion_prestige_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"champion_id" integer NOT NULL,
	"source_id" text NOT NULL,
	"etag" text,
	"data" jsonb NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "prestige_shared" (
	"key" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "champion_prestige" ADD CONSTRAINT "champion_prestige_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "champion_prestige_champion_unique" ON "champion_prestige" USING btree ("champion_id");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "champion_prestige_source_unique" ON "champion_prestige" USING btree ("source_id");