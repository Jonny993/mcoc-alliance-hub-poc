CREATE TABLE "war_team_champions" (
	"war_id" integer NOT NULL,
	"member_id" integer NOT NULL,
	"champion_id" integer NOT NULL,
	CONSTRAINT "war_team_champions_war_id_member_id_champion_id_pk" PRIMARY KEY("war_id","member_id","champion_id")
);
--> statement-breakpoint
ALTER TABLE "war_team_champions" ADD CONSTRAINT "war_team_champions_war_id_wars_id_fk" FOREIGN KEY ("war_id") REFERENCES "public"."wars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_team_champions" ADD CONSTRAINT "war_team_champions_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_team_champions" ADD CONSTRAINT "war_team_champions_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;