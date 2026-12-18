CREATE TYPE "public"."member_role" AS ENUM('admin', 'officer', 'member');--> statement-breakpoint
CREATE TABLE "alliance_members" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "alliance_members_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"alliance_id" integer NOT NULL,
	"in_game_name" text NOT NULL,
	"telegram_name" text,
	"battlegroup" smallint NOT NULL,
	"role" "member_role" DEFAULT 'member' NOT NULL,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "alliance_members_battlegroup_range" CHECK ("alliance_members"."battlegroup" between 1 and 3)
);
--> statement-breakpoint
CREATE TABLE "alliances" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "alliances_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "alliance_members" ADD CONSTRAINT "alliance_members_alliance_id_alliances_id_fk" FOREIGN KEY ("alliance_id") REFERENCES "public"."alliances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "alliance_members_name_unique" ON "alliance_members" USING btree ("alliance_id",lower("in_game_name"));--> statement-breakpoint
CREATE UNIQUE INDEX "alliance_members_user_unique" ON "alliance_members" USING btree ("alliance_id","user_id");--> statement-breakpoint
CREATE INDEX "alliance_members_battlegroup_idx" ON "alliance_members" USING btree ("alliance_id","battlegroup");--> statement-breakpoint
CREATE UNIQUE INDEX "alliances_name_unique" ON "alliances" USING btree (lower("name"));