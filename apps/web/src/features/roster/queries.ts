import "server-only";

import { champions, rosterEntries } from "@mcoc/db/schema";
import { asc, eq } from "drizzle-orm";

import { championPortraitUrl } from "@/lib/assets";
import { db } from "@/lib/db";

import { prestigeFor } from "./prestige-data";
import type { ChampionOption, RosterCardData } from "./types";

/** Every entry of a member's roster, unfiltered (a roster has a few hundred entries at most). */
export async function getRoster(memberId: number): Promise<RosterCardData[]> {
  const rows = await db()
    .select({
      id: rosterEntries.id,
      championId: champions.id,
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      imageUrl: champions.imageUrl,
      maxRarity: champions.maxRarity,
      stars: rosterEntries.stars,
      rank: rosterEntries.rank,
      signature: rosterEntries.signature,
      ascension: rosterEntries.ascension,
      rankEstimated: rosterEntries.rankEstimated,
      signatureEstimated: rosterEntries.signatureEstimated,
    })
    .from(rosterEntries)
    .innerJoin(champions, eq(champions.id, rosterEntries.championId))
    .where(eq(rosterEntries.memberId, memberId));
  const prestige = await prestigeFor(
    rows.map((row) => ({
      championId: row.championId,
      stars: row.stars,
      rank: row.rank,
      signature: row.signature,
      ascension: row.ascension,
    })),
  );
  return rows.map(({ slug, ...row }, index) => ({
    ...row,
    portraitUrl: championPortraitUrl(slug),
    prestige: prestige[index] ?? null,
  }));
}

/** All champions, by name, for the picker in the add dialog. */
export async function getChampionOptions(): Promise<ChampionOption[]> {
  const rows = await db()
    .select({
      id: champions.id,
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      imageUrl: champions.imageUrl,
      maxRarity: champions.maxRarity,
    })
    .from(champions)
    .orderBy(asc(champions.name));
  return rows.map(({ slug, ...row }) => ({ ...row, portraitUrl: championPortraitUrl(slug) }));
}
