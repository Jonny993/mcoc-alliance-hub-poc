ALTER TABLE "alliance_members" ADD COLUMN "linked_at" timestamp with time zone;--> statement-breakpoint
-- Players that already have an account have had it since they were added.
UPDATE "alliance_members" SET "linked_at" = "created_at" WHERE "user_id" IS NOT NULL;--> statement-breakpoint
-- Kept by the database, so every way of linking an account (invite, officer, copy, import) sets it.
CREATE FUNCTION "alliance_members_linked_at"() RETURNS trigger AS $$
BEGIN
  IF NEW."user_id" IS NULL THEN
    NEW."linked_at" := NULL;
  ELSIF TG_OP = 'INSERT' OR OLD."user_id" IS DISTINCT FROM NEW."user_id" THEN
    NEW."linked_at" := now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
CREATE TRIGGER "alliance_members_linked_at" BEFORE INSERT OR UPDATE OF "user_id" ON "alliance_members"
FOR EACH ROW EXECUTE FUNCTION "alliance_members_linked_at"();
