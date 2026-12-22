-- Existing alliances get a tag from the initials of their name, then a slug from the tag.
ALTER TABLE "alliances" ADD COLUMN "slug" text;--> statement-breakpoint
UPDATE "alliances" SET "tag" = coalesce(nullif((SELECT string_agg(upper(left(word, 1)), '') FROM regexp_split_to_table("name", '\s+') AS word), ''), 'A') WHERE "tag" = '';--> statement-breakpoint
-- A slug that is empty or reserved by the app becomes "a<id>"; a repeated one gets the id appended.
UPDATE "alliances" SET "slug" = slugs.slug FROM (
	SELECT id, CASE
		WHEN base = '' OR base IN ('admin','api','assets','champions','counters','dashboard','defense','health','hub','icons','invite','login','members','more','relics','roster','settings','stats','videos','war','welcome') THEN 'a' || id
		WHEN row_number() OVER (PARTITION BY base ORDER BY id) > 1 THEN base || id
		ELSE base
	END AS slug
	FROM (SELECT id, regexp_replace(lower("tag"), '[^a-z0-9]', '', 'g') AS base FROM "alliances") AS bases
) AS slugs WHERE "alliances".id = slugs.id;--> statement-breakpoint
ALTER TABLE "alliances" ALTER COLUMN "slug" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "alliances" ADD CONSTRAINT "alliances_slug_unique" UNIQUE("slug");
