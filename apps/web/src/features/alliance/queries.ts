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
      // admin, then officer, then member; then by name, ignoring case
      sql`case ${allianceMembers.role} when 'admin' then 0 when 'officer' then 1 else 2 end`,
      sql`lower(${allianceMembers.inGameName})`,
    );
  return { alliance, members };
}
