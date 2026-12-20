import "server-only";

import { allianceMembers, alliances, type Alliance, type AllianceMember } from "@mcoc/db/schema";
import { asc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";

export interface AllianceOverview {
  alliance: Alliance;
  members: AllianceMember[];
}

/** The alliance and its members. The app has one alliance for now: the first one created. */
export async function getAlliance(): Promise<AllianceOverview | null> {
  const [alliance] = await db().select().from(alliances).orderBy(asc(alliances.id)).limit(1);
  if (!alliance) return null;
  const members = await db()
    .select()
    .from(allianceMembers)
    .where(eq(allianceMembers.allianceId, alliance.id))
    .orderBy(
      asc(allianceMembers.battlegroup),
      // officers first, then members; then by name, ignoring case
      sql`case ${allianceMembers.role} when 'officer' then 0 else 1 end`,
      sql`lower(${allianceMembers.inGameName})`,
    );
  return { alliance, members };
}

/** Just the name of the alliance, for the page header. `undefined` when there is none or the database is out of reach. */
export async function getAllianceName(): Promise<string | undefined> {
  try {
    const [alliance] = await db()
      .select({ name: alliances.name })
      .from(alliances)
      .orderBy(asc(alliances.id))
      .limit(1);
    return alliance?.name;
  } catch (error) {
    console.error("Alliance name unavailable", error);
    return undefined;
  }
}

export interface AllianceSummary {
  id: number;
  name: string;
}

/** Every alliance of the hub, oldest first. */
export async function getAllianceSummaries(): Promise<AllianceSummary[]> {
  return db()
    .select({ id: alliances.id, name: alliances.name })
    .from(alliances)
    .orderBy(asc(alliances.id));
}
