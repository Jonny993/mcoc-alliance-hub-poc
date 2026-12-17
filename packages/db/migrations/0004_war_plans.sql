CREATE TABLE "war_plans" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "war_plans_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"map" text DEFAULT 'classic' NOT NULL,
	"season" integer,
	"data" jsonb DEFAULT '{"bans":[],"battlegroups":[{"nodes":{}},{"nodes":{}},{"nodes":{}}]}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
