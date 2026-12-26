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
  /** Whether the champion can be ascended (wiki infobox); null when the wiki does not say. */
  ascendable: boolean | null;
  /** Wiki "Champion Tags" and "Origin" categories: alignment, size, playstyle, affiliations. */
  tags: string[];
  /** Wiki "Ability" categories: abilities, immunities and resistances. */
  abilities: string[];
  /** Wiki "Mechanics": what the kit does (CC BY-SA). */
  usageMechanics: string | null;
  /** Wiki "Attacker Summary": how to use the champion on attack. */
  usageAttacker: string | null;
  /** Wiki "Defender Summary": what the champion does on defense. */
  usageDefender: string | null;
}

/** How the wiki groups its categories; categories in neither list are ignored. */
export interface CategoryGroups {
  tags: ReadonlySet<string>;
  abilities: ReadonlySet<string>;
}

const NO_GROUPS: CategoryGroups = { tags: new Set(), abilities: new Set() };

function groupCategories(categories: string[], groups: CategoryGroups) {
  const names = categories.map((category) => category.replace(/^Category:/, ""));
  const sorted = (list: string[]) => [...new Set(list)].sort((a, b) => a.localeCompare(b, "en"));
  return {
    tags: sorted(names.filter((name) => groups.tags.has(name))),
    abilities: sorted(names.filter((name) => groups.abilities.has(name))),
  };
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
export function toChampionRecord(
  page: WikiPage,
  groups: CategoryGroups = NO_GROUPS,
): ChampionRecord | { skipped: SkipReason } {
  if (page.categories.includes(UNPLAYABLE_CATEGORY)) return { skipped: "unplayable" };

  const classes = Object.entries(CLASS_CATEGORIES)
    .filter(([category]) => page.categories.includes(category))
    .map(([, value]) => value);
  if (classes.length === 0) return { skipped: "no-class" };
  if (classes.length > 1) return { skipped: "several-classes" };

  const rarities = Object.entries(RARITY_CATEGORIES)
    .filter(([category]) => page.categories.includes(category))
    .map(([, value]) => value);

  // Trophy recruits stop below 6★; real trophy champions (Thanos) reach it.
  if (page.categories.includes(TROPHY_CATEGORY) && Math.max(0, ...rarities) < 6) {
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
    ascendable: page.ascendable ?? null,
    usageMechanics: page.usage?.mechanics ?? null,
    usageAttacker: page.usage?.attacker ?? null,
    usageDefender: page.usage?.defender ?? null,
    ...groupCategories(page.categories, groups),
  };
}

export interface ChampionSelection {
  champions: ChampionRecord[];
  skipped: { title: string; reason: SkipReason }[];
}

/** Splits wiki pages into champion records and skipped pages, sorted by name. */
export function selectChampions(
  pages: WikiPage[],
  groups: CategoryGroups = NO_GROUPS,
): ChampionSelection {
  const champions: ChampionRecord[] = [];
  const skipped: ChampionSelection["skipped"] = [];
  for (const page of pages) {
    const result = toChampionRecord(page, groups);
    if ("skipped" in result) skipped.push({ title: page.title, reason: result.skipped });
    else champions.push(result);
  }
  champions.sort((a, b) => a.name.localeCompare(b.name, "en"));
  return { champions, skipped };
}
