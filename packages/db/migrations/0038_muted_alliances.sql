CREATE TABLE "notification_muted_alliances" (
	"user_id" text NOT NULL,
	"alliance_id" integer NOT NULL,
	CONSTRAINT "notification_muted_alliances_user_id_alliance_id_pk" PRIMARY KEY("user_id","alliance_id")
);
--> statement-breakpoint
ALTER TABLE "notification_muted_alliances" ADD CONSTRAINT "notification_muted_alliances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_muted_alliances" ADD CONSTRAINT "notification_muted_alliances_alliance_id_alliances_id_fk" FOREIGN KEY ("alliance_id") REFERENCES "public"."alliances"("id") ON DELETE cascade ON UPDATE no action;