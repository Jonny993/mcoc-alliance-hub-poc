ALTER TABLE "alliance_members" ADD COLUMN "linked_at" timestamp with time zone;--> statement-breakpoint
-- Players that already have an account: every way of linking one also sets "updated_at", and the
-- players of one account that were added later were linked later. A rename or a move since then can
-- blur it for an account with several players; an officer fixes the order by unlinking a player and
-- linking it again with Alt account of.
UPDATE "alliance_members" SET "linked_at" = "updated_at" WHERE "user_id" IS NOT NULL;--> statement-breakpoint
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
