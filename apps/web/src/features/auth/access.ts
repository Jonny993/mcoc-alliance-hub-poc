import "server-only";

import { allianceMembers, alliances } from "@mcoc/db/schema";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { cache } from "react";

import { ALLIANCE_COOKIE, ALLIANCE_HEADER } from "@/features/alliance/slug";
import { localOpenMode } from "@/lib/auth";
import { db } from "@/lib/db";

import {
  isHubAdminEmail,
  pickMembership,
  playerCookieName,
  TEST_AS_PLAYER_COOKIE,
  type AccessRole,
  type Membership,
} from "./access-rules";
import { getSessionUser } from "./session";

export interface Viewer {
  signedIn: boolean;
  userId: string | null;
  name: string | null;
  /** Creates and manages every alliance of the hub. */
  hubAdmin: boolean;
  /** The hub admin plays one of their players and wants only that player's rights, to test them. */
  testingAsPlayer: boolean;
  /** A hub admin who also plays: may switch the test on. */
  canTestAsPlayer: boolean;
  /** Member rows linked to the account. */
  memberships: Membership[];
}

/** The player remembered on this device for an alliance, if the cookie holds a number. */
async function rememberedPlayer(allianceId: number): Promise<number | undefined> {
  const value = Number((await cookies()).get(playerCookieName(allianceId))?.value);
  return Number.isInteger(value) && value > 0 ? value : undefined;
}

/** Who is asking. Cached for the duration of a request. */
export const getViewer = cache(async (): Promise<Viewer> => {
  // Reading the cookies first keeps every caller out of the static build.
  await cookies();
  if (localOpenMode())
    return {
      signedIn: true,
      userId: null,
      name: null,
      hubAdmin: true,
      testingAsPlayer: false,
      canTestAsPlayer: false,
      memberships: [],
    };
  const user = await getSessionUser();
  if (!user)
    return {
      signedIn: false,
      userId: null,
      name: null,
      hubAdmin: false,
      testingAsPlayer: false,
      canTestAsPlayer: false,
      memberships: [],
    };
  const memberships = await db()
    .select({
      allianceId: allianceMembers.allianceId,
      memberId: allianceMembers.id,
      role: allianceMembers.role,
    })
    .from(allianceMembers)
    .where(and(eq(allianceMembers.userId, user.id), isNull(allianceMembers.disabledAt)))
    // The player the account has had longest comes first.
    .orderBy(asc(allianceMembers.linkedAt), asc(allianceMembers.id));
  // Only a real hub admin can ask for this, and it only takes rights away.
  const isAdmin = isHubAdminEmail(user, process.env.HUB_ADMIN_EMAILS);
  const testing =
    isAdmin &&
    memberships.length > 0 &&
    (await cookies()).get(TEST_AS_PLAYER_COOKIE)?.value === "1";
  return {
    signedIn: true,
    userId: user.id,
    name: user.name,
    hubAdmin: isAdmin && !testing,
    testingAsPlayer: testing,
    canTestAsPlayer: isAdmin && memberships.length > 0,
    memberships,
  };
});

export interface MyAlliance {
  id: number;
  name: string;
  tag: string;
  slug: string;
  memberCount: number;
  /** In-game name of the viewer in this alliance, when they play in it. */
  playsAs: string | null;
  role: AccessRole;
}

/** The alliances the viewer can enter, deleted ones excluded: all of them for the hub admin, else those they play in. */
export const getMyAlliances = cache(async (): Promise<MyAlliance[]> => {
  const viewer = await getViewer();
  if (!viewer.hubAdmin && viewer.memberships.length === 0) return [];
  const rows = await db()
    .select({
      id: alliances.id,
      name: alliances.name,
      tag: alliances.tag,
      slug: alliances.slug,
      memberCount: sql<number>`count(${allianceMembers.id})::int`,
    })
    .from(alliances)
    .leftJoin(
      allianceMembers,
      and(eq(allianceMembers.allianceId, alliances.id), isNull(allianceMembers.disabledAt)),
    )
    .where(isNull(alliances.archivedAt))
    .groupBy(alliances.id)
    .orderBy(asc(alliances.id));
  const active = new Map<number, Membership>();
  for (const allianceId of new Set(viewer.memberships.map((row) => row.allianceId))) {
    const row = pickMembership(viewer.memberships, allianceId, await rememberedPlayer(allianceId));
    if (row) active.set(allianceId, row);
  }
  const mine = active;
  const names = new Map<number, string>();
  for (const membership of active.values()) {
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
  slug: string;
  role: AccessRole;
  /** The viewer's member row in this alliance, if they play in it. */
  memberId: number | null;
}

/**
 * What the viewer may do in the alliance of the address, or null when they may not enter it. On a
 * page without an alliance it is the last one visited, or the only one there is.
 */
export const getAccess = cache(async (): Promise<Access | null> => {
  const viewer = await getViewer();
  const mine = await getMyAlliances();
  const inAddress = (await headers()).get(ALLIANCE_HEADER);
  const wanted = inAddress ?? (await cookies()).get(ALLIANCE_COOKIE)?.value;
  const found = mine.find((entry) => entry.slug === wanted);
  const alliance = found ?? (!inAddress && mine.length === 1 ? mine[0] : undefined);
  if (!alliance) return null;
  const membership = pickMembership(
    viewer.memberships,
    alliance.id,
    await rememberedPlayer(alliance.id),
  );
  return {
    allianceId: alliance.id,
    slug: alliance.slug,
    role: alliance.role,
    memberId: membership?.memberId ?? null,
  };
});

/**
 * The alliance the menus lead to. A page without one (Game settings, the catalog) on a device that
 * has not visited any yet still needs somewhere to send them: the alliance the viewer plays in,
 * else the first. Only for links: every page checks its own access.
 */
export const getMenuAccess = cache(async (): Promise<Pick<Access, "slug" | "role"> | null> => {
  const access = await getAccess();
  if (access || (await headers()).get(ALLIANCE_HEADER)) return access;
  const viewer = await getViewer();
  const mine = await getMyAlliances();
  const played = new Set(viewer.memberships.map((row) => row.allianceId));
  return mine.find((entry) => played.has(entry.id)) ?? mine[0] ?? null;
});

export interface MyPlayer {
  id: number;
  name: string;
  role: "officer" | "member";
  battlegroup: number;
  active: boolean;
}

/** The players the viewer has in the alliance they are looking at; more than one is rare. */
export const getMyPlayers = cache(async (): Promise<MyPlayer[]> => {
  const viewer = await getViewer();
  if (!viewer.userId) return [];
  const access = await getAccess();
  // The alliance in use, when the account plays there. A page with no alliance of its own
  // (Settings), or one where a hub admin has no player, shows the first alliance it does play in.
  const inUse = access?.allianceId;
  const allianceId = viewer.memberships.some((row) => row.allianceId === inUse)
    ? inUse
    : viewer.memberships[0]?.allianceId;
  if (allianceId === undefined) return [];
  const activeId =
    (access?.allianceId === allianceId ? access.memberId : undefined) ??
    pickMembership(viewer.memberships, allianceId, await rememberedPlayer(allianceId))?.memberId;
  const rows = await db()
    .select({
      id: allianceMembers.id,
      name: allianceMembers.inGameName,
      role: allianceMembers.role,
      battlegroup: allianceMembers.battlegroup,
    })
    .from(allianceMembers)
    .where(
      and(
        eq(allianceMembers.allianceId, allianceId),
        eq(allianceMembers.userId, viewer.userId),
        isNull(allianceMembers.disabledAt),
      ),
    )
    .orderBy(asc(allianceMembers.linkedAt), asc(allianceMembers.id));
  return rows.map((row) => ({ ...row, active: row.id === activeId }));
});
