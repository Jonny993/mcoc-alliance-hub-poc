CREATE TABLE "roster_entries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "roster_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"member_id" integer NOT NULL,
	"champion_id" integer NOT NULL,
	"stars" smallint NOT NULL,
	"rank" smallint NOT NULL,
	"signature" smallint DEFAULT 0 NOT NULL,
	"ascension" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roster_entries_stars_range" CHECK ("roster_entries"."stars" between 1 and 7),
	CONSTRAINT "roster_entries_rank_range" CHECK ("roster_entries"."rank" between 1 and 6),
	CONSTRAINT "roster_entries_signature_range" CHECK ("roster_entries"."signature" between 0 and 200),
	CONSTRAINT "roster_entries_ascension_range" CHECK ("roster_entries"."ascension" between 0 and 4)
);
--> statement-breakpoint
ALTER TABLE "roster_entries" ADD CONSTRAINT "roster_entries_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roster_entries" ADD CONSTRAINT "roster_entries_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "roster_entries_unique" ON "roster_entries" USING btree ("member_id","champion_id","stars");--> statement-breakpoint
CREATE INDEX "roster_entries_champion_idx" ON "roster_entries" USING btree ("champion_id");