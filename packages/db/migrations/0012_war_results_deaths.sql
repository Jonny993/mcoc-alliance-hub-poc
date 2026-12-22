CREATE TABLE "war_node_deaths" (
	"war_node_id" integer NOT NULL,
	"champion_id" integer NOT NULL,
	"deaths" smallint NOT NULL,
	CONSTRAINT "war_node_deaths_war_node_id_champion_id_pk" PRIMARY KEY("war_node_id","champion_id"),
	CONSTRAINT "war_node_deaths_positive" CHECK ("war_node_deaths"."deaths" > 0)
);
--> statement-breakpoint
ALTER TABLE "wars" ADD COLUMN "result" text;--> statement-breakpoint
ALTER TABLE "war_node_deaths" ADD CONSTRAINT "war_node_deaths_war_node_id_war_nodes_id_fk" FOREIGN KEY ("war_node_id") REFERENCES "public"."war_nodes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "war_node_deaths" ADD CONSTRAINT "war_node_deaths_champion_id_champions_id_fk" FOREIGN KEY ("champion_id") REFERENCES "public"."champions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wars" ADD CONSTRAINT "wars_result_values" CHECK ("wars"."result" in ('won', 'lost', 'drawn'));