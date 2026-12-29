DROP INDEX "alliance_members_user_unique";--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "member_id" integer;--> statement-breakpoint
ALTER TABLE "activity_log" ADD COLUMN "member_id" integer;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_member_id_alliance_members_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."alliance_members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "alliance_members_user_idx" ON "alliance_members" USING btree ("alliance_id","user_id");