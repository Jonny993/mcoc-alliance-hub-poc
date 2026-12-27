-- Safe to run again, as 0032.
CREATE TABLE IF NOT EXISTS "attack_checks" (
	"war_id" integer NOT NULL,
	"member_id" integer NOT NULL,
	"joined" boolean,
	"answered_at" timestamp with time zone,
	"reminded_at" timestamp with time zone,
	CONSTRAINT "attack_checks_war_id_member_id_pk" PRIMARY KEY("war_id","member_id"),
	CONSTRAINT "attack_checks_war_id_wars_id_fk" FOREIGN KEY ("war_id") REFERENCES "public"."wars"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "attack_checks_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "reminder_preferences" (
	"user_id" text PRIMARY KEY NOT NULL,
	"every_hours" smallint DEFAULT 4 NOT NULL,
	"time_zone" text,
	CONSTRAINT "reminder_preferences_every_hours" CHECK ("reminder_preferences"."every_hours" in (4, 6, 8)),
	CONSTRAINT "reminder_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action
);
