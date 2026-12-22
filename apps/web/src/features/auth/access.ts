import "server-only";

import { allianceMembers, alliances } from "@mcoc/db/schema";
import { asc, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";

import { localOpenMode } from "@/lib/auth";
import { db } from "@/lib/db";

import { isHubAdminEmail, type AccessRole, type Membership } from "./access-rules";
import { getSessionUser } from "./session";

/** Cookie with the id of the alliance being looked at. Never trusted: checked on every request. */
export const ALLIANCE_COOKIE = "alliance";

export interface Viewer {
  signedIn: boolean;
  name: string | null;
  /** Creates and manages every alliance of the hub. */
  hubAdmin: boolean;
  /** Member rows linked to the account. */
  memberships: Membership[];
}

/** Who is asking. Cached for the duration of a request. */
export const getViewer = cache(async (): Promise<Viewer> => {
  // Reading the cookies first keeps every caller out of the static build.
  await cookies();
  if (localOpenMode()) return { signedIn: true, name: null, hubAdmin: true, memberships: [] };
  const user = await getSessionUser();
  if (!user) return { signedIn: false, name: null, hubAdmin: false, memberships: [] };
  const memberships = await db()
    .select({
      allianceId: allianceMembers.allianceId,
      memberId: allianceMembers.id,
      role: allianceMembers.role,
    })
    .from(allianceMembers)
    .where(eq(allianceMembers.userId, user.id));
  return {
    signedIn: true,
    name: user.name,
    hubAdmin: isHubAdminEmail(user, process.env.HUB_ADMIN_EMAILS),
    memberships,
  };
});

export interface MyAlliance {
  id: number;
  name: string;
  tag: string;
  memberCount: number;
  /** In-game name of the viewer in this alliance, when they play in it. */
  playsAs: string | null;
  role: AccessRole;
}

/** The alliances the viewer can enter: all of them for the hub admin, else those they play in. */
export const getMyAlliances = cache(async (): Promise<MyAlliance[]> => {
  const viewer = await getViewer();
  if (!viewer.hubAdmin && viewer.memberships.length === 0) return [];
  const rows = await db()
    .select({
      id: alliances.id,
      name: alliances.name,
      tag: alliances.tag,
      memberCount: sql<number>`count(${allianceMembers.id})::int`,
    })
    .from(alliances)
    .leftJoin(allianceMembers, eq(allianceMembers.allianceId, alliances.id))
    .groupBy(alliances.id)
    .orderBy(asc(alliances.id));
  const mine = new Map(viewer.memberships.map((row) => [row.allianceId, row]));
  const names = new Map<number, string>();
  for (const membership of viewer.memberships) {
    const [member] = await db()
      .select({ name: allianceMembers.inGameName })
      .from(allianceMembers)
      .where(eq(allianceMembers.id, membership.memberId))
      .limit(1);
    if (member) names.set(membership.allianceId, member.name);
  }
  return rows
    .filter((row) => viewer.hubAdmin || mine.has(row.id))
    .map((row) => ({
      ...row,
      playsAs: names.get(row.id) ?? null,
      role: viewer.hubAdmin ? ("admin" as const) : (mine.get(row.id)?.role ?? "member"),
    }));
});

export interface Access {
  allianceId: number;
  role: AccessRole;
  /** The viewer's member row in this alliance, if they play in it. */
  memberId: number | null;
}

/**
 * What the viewer may do in the alliance they entered, or null when there is none they may enter.
 * With a single alliance to choose from there is nothing to choose.
 */
export const getAccess = cache(async (): Promise<Access | null> => {
  const viewer = await getViewer();
  const mine = await getMyAlliances();
  const chosen = Number((await cookies()).get(ALLIANCE_COOKIE)?.value);
  const alliance =
    mine.find((entry) => entry.id === chosen) ?? (mine.length === 1 ? mine[0] : null);
  if (!alliance) return null;
  const membership = viewer.memberships.find((row) => row.allianceId === alliance.id);
  return { allianceId: alliance.id, role: alliance.role, memberId: membership?.memberId ?? null };
});

/** Remembers the alliance being looked at. Call only from a server action. */
export async function rememberAlliance(allianceId: number): Promise<void> {
  (await cookies()).set(ALLIANCE_COOKIE, String(allianceId), {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: Boolean(process.env.VERCEL_ENV),
    maxAge: 60 * 60 * 24 * 365,
  });
}
