ALTER TABLE "alliance_members" ALTER COLUMN "role" SET DATA TYPE text;--> statement-breakpoint
UPDATE "alliance_members" SET "role" = 'member' WHERE "role" = 'admin';--> statement-breakpoint
ALTER TABLE "alliance_members" ALTER COLUMN "role" SET DEFAULT 'member'::text;--> statement-breakpoint
DROP TYPE "public"."member_role";--> statement-breakpoint
CREATE TYPE "public"."member_role" AS ENUM('officer', 'member');--> statement-breakpoint
ALTER TABLE "alliance_members" ALTER COLUMN "role" SET DEFAULT 'member'::"public"."member_role";--> statement-breakpoint
ALTER TABLE "alliance_members" ALTER COLUMN "role" SET DATA TYPE "public"."member_role" USING "role"::"public"."member_role";--> statement-breakpoint
ALTER TABLE "alliances" ADD COLUMN "owner_user_id" text;