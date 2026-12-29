import "server-only";

import { allianceMembers, alliances, champions } from "@mcoc/db/schema";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";

/** The in-game name of a player, for the summary of a change. Never throws. */
export async function memberLabel(memberId: number | null | undefined): Promise<string> {
  if (!memberId) return "a player";
  try {
    const [row] = await db()
      .select({ name: allianceMembers.inGameName })
      .from(allianceMembers)
      .where(eq(allianceMembers.id, memberId))
      .limit(1);
    return row?.name ?? "a player";
  } catch {
    return "a player";
  }
}

/** "Doctor Strange" or "Doctor Strange 7★". Never throws. */
export async function championLabel(
  championId: number | null | undefined,
  stars?: number | null,
): Promise<string> {
  if (!championId) return "a champion";
  try {
    const [row] = await db()
      .select({ name: champions.name })
      .from(champions)
      .where(eq(champions.id, championId))
      .limit(1);
    const name = row?.name ?? "a champion";
    return stars ? `${name} ${stars}★` : name;
  } catch {
    return "a champion";
  }
}

/** The tag of an alliance. Never throws. */
export async function allianceLabel(allianceId: number): Promise<string> {
  try {
    const [row] = await db()
      .select({ tag: alliances.tag })
      .from(alliances)
      .where(eq(alliances.id, allianceId))
      .limit(1);
    return row?.tag ?? "an alliance";
  } catch {
    return "an alliance";
  }
}
