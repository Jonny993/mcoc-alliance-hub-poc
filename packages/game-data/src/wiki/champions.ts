import type { ChampionClass } from "@mcoc/db/schema";

import {
  CLASS_CATEGORIES,
  RARITY_CATEGORIES,
  TROPHY_CATEGORY,
  UNPLAYABLE_CATEGORY,
  type WikiPage,
} from "./api";
import { WIKI_SOURCE, wikiPageUrl } from "./source";

export interface ChampionRecord {
  slug: string;
  name: string;
  championClass: ChampionClass;
  maxRarity: number | null;
  source: string;
  sourceId: string;
  sourceUrl: string;
  /** Portrait hosted by the wiki (Kabam art, shown with attribution). */
  imageUrl: string | null;
}

export type SkipReason = "unplayable" | "no-class" | "several-classes" | "trophy-recruit";

/** URL-safe identifier: "Captain America (WWII)" → "captain-america-wwii". */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A wiki page is a playable champion when it is not marked unplayable and has exactly one
 * class category (generic pages and NPCs such as Adaptoid list all six). Trophy champions with
 * no 6★/7★ tier are generic recruits (Doombot, Henchpool, Sentinelbot, Symbioid…) and are left out.
 */
export function toChampionRecord(page: WikiPage): ChampionRecord | { skipped: SkipReason } {
  if (page.categories.includes(UNPLAYABLE_CATEGORY)) return { skipped: "unplayable" };

  const classes = Object.entries(CLASS_CATEGORIES)
    .filter(([category]) => page.categories.includes(category))
    .map(([, value]) => value);
  if (classes.length === 0) return { skipped: "no-class" };
  if (classes.length > 1) return { skipped: "several-classes" };

  const rarities = Object.entries(RARITY_CATEGORIES)
    .filter(([category]) => page.categories.includes(category))
    .map(([, value]) => value);

  if (rarities.length === 0 && page.categories.includes(TROPHY_CATEGORY)) {
    return { skipped: "trophy-recruit" };
  }

  return {
    slug: slugify(page.title),
    name: page.title,
    championClass: classes[0] as ChampionClass,
    maxRarity: rarities.length > 0 ? Math.max(...rarities) : null,
    source: WIKI_SOURCE,
    sourceId: String(page.pageid),
    sourceUrl: wikiPageUrl(page.title),
    imageUrl: page.imageUrl ?? null,
  };
}

export interface ChampionSelection {
  champions: ChampionRecord[];
  skipped: { title: string; reason: SkipReason }[];
}

/** Splits wiki pages into champion records and skipped pages, sorted by name. */
export function selectChampions(pages: WikiPage[]): ChampionSelection {
  const champions: ChampionRecord[] = [];
  const skipped: ChampionSelection["skipped"] = [];
  for (const page of pages) {
    const result = toChampionRecord(page);
    if ("skipped" in result) skipped.push({ title: page.title, reason: result.skipped });
    else champions.push(result);
  }
  champions.sort((a, b) => a.name.localeCompare(b.name, "en"));
  return { champions, skipped };
}
