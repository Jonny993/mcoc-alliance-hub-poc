CREATE TABLE "saved_defense_nodes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "saved_defense_nodes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"saved_defense_id" integer NOT NULL,
	"battlegroup" smallint NOT NULL,
	"node" smallint NOT NULL,
	"member_id" integer NOT NULL,
	"champion_id" integer NOT NULL,
	"stars" smallint NOT NULL,
	CONSTRAINT "saved_defense_nodes_battlegroup_range" CHECK ("saved_defense_nodes"."battlegroup" between 1 and 3),
	CONSTRAINT "saved_defense_nodes_node_range" CHECK ("saved_defense_nodes"."node" between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "saved_defenses" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "saved_defenses_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"alliance_id" integer NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_defense_nodes" ADD CONSTRAINT "saved_defense_nodes_saved_defense_id_saved_defenses_id_fk" FOREIGN KEY ("saved_defense_id") REFERENCES "public"."saved_defenses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_defense_nodes" ADD CONSTRAINT "saved_defense_nodes_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_defense_nodes" ADD CONSTRAINT "saved_defense_nodes_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_defenses" ADD CONSTRAINT "saved_defenses_alliance_id_alliances_id_fk" FOREIGN KEY ("alliance_id") REFERENCES "public"."alliances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "saved_defense_nodes_unique" ON "saved_defense_nodes" USING btree ("saved_defense_id","battlegroup","node");--> statement-breakpoint
CREATE INDEX "saved_defenses_alliance_idx" ON "saved_defenses" USING btree ("alliance_id");