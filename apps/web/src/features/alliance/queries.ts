import "server-only";

import {
  accounts,
  allianceAccounts,
  allianceInvites,
  allianceMembers,
  alliances,
  rosterEntries,
  users,
  type Alliance,
  type AllianceMember,
  type MemberRole,
} from "@mcoc/db/schema";
import { alias } from "drizzle-orm/pg-core";
import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";

import { getAccess } from "@/features/auth/access";
import { allianceTitle } from "./title";
import { db } from "@/lib/db";

export interface AllianceOverview {
  alliance: Alliance;
  members: AllianceMember[];
}

/** The alliance being looked at and its members; null when there is none the viewer may enter. */
export async function getAlliance(): Promise<AllianceOverview | null> {
  const access = await getAccess();
  if (!access) return null;
  const [alliance] = await db()
    .select()
    .from(alliances)
    .where(eq(alliances.id, access.allianceId))
    .limit(1);
  if (!alliance) return null;
  const members = await db()
    .select()
    .from(allianceMembers)
    .where(and(eq(allianceMembers.allianceId, alliance.id), isNull(allianceMembers.disabledAt)))
    .orderBy(
      asc(allianceMembers.battlegroup),
      // officers first, then members; then by name, ignoring case
      sql`case ${allianceMembers.role} when 'officer' then 0 else 1 end`,
      sql`lower(${allianceMembers.inGameName})`,
    );
  return { alliance, members };
}

/** "[TAG] Name" of the alliance being looked at, for the page header. */
export async function getAllianceName(): Promise<string | undefined> {
  try {
    const overview = await getAlliance();
    if (!overview) return undefined;
    return allianceTitle(overview.alliance.tag, overview.alliance.name);
  } catch (error) {
    console.error("Alliance name unavailable", error);
    return undefined;
  }
}

export interface InviteRow {
  id: number;
  createdAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  /** Set for the link of one player. */
  memberName: string | null;
  /** The player of the link already has an account: the link is spent. */
  used: boolean;
}

export interface AccountRow {
  id: number;
  userId: string;
  name: string;
  /** Sign-in methods of the account, e.g. discord, google, telegram. */
  providers: string[];
  joinedAt: Date;
}

export interface AccessOverview {
  invites: InviteRow[];
  accounts: AccountRow[];
}

/** Invites and joined accounts of an alliance, for the admin page. */
export async function getAccessOverview(allianceId: number): Promise<AccessOverview> {
  const invites = await db()
    .select({
      id: allianceInvites.id,
      createdAt: allianceInvites.createdAt,
      expiresAt: allianceInvites.expiresAt,
      revokedAt: allianceInvites.revokedAt,
      memberName: allianceMembers.inGameName,
      used: sql<boolean>`${allianceMembers.userId} is not null`,
    })
    .from(allianceInvites)
    .leftJoin(allianceMembers, eq(allianceMembers.id, allianceInvites.memberId))
    .where(eq(allianceInvites.allianceId, allianceId))
    .orderBy(desc(allianceInvites.createdAt))
    .limit(10);
  const rows = await db()
    .select({
      id: allianceAccounts.id,
      userId: allianceAccounts.userId,
      name: users.name,
      joinedAt: allianceAccounts.joinedAt,
      providerId: accounts.providerId,
    })
    .from(allianceAccounts)
    .innerJoin(users, eq(users.id, allianceAccounts.userId))
    .leftJoin(accounts, eq(accounts.userId, users.id))
    .where(
      and(
        eq(allianceAccounts.allianceId, allianceId),
        // The account of a disabled member is not waiting for a player: it has one.
        sql`not exists (select 1 from ${allianceMembers} m
          where m.alliance_id = ${allianceAccounts.allianceId}
            and m.user_id = ${allianceAccounts.userId} and m.disabled_at is not null)`,
      ),
    )
    .orderBy(asc(users.name));
  const byAccount = new Map<number, AccountRow>();
  for (const row of rows) {
    const entry = byAccount.get(row.id) ?? {
      id: row.id,
      userId: row.userId,
      name: row.name,
      providers: [],
      joinedAt: row.joinedAt,
    };
    const provider = row.providerId?.replace("-oidc", "");
    if (provider && !entry.providers.includes(provider)) entry.providers.push(provider);
    byAccount.set(row.id, entry);
  }
  return { invites, accounts: [...byAccount.values()] };
}

export interface DisabledMemberRow {
  id: number;
  inGameName: string;
  /** The battlegroup they were in. */
  battlegroup: number;
  role: MemberRole;
  disabledAt: Date;
  disabledByName: string | null;
  /** Name of the linked account; null when they never had one. */
  accountName: string | null;
  rosterSize: number;
}

/** The removed players of an alliance, latest first. For the hub admin only. */
export async function getDisabledMembers(allianceId: number): Promise<DisabledMemberRow[]> {
  const remover = alias(users, "remover");
  const rows = await db()
    .select({
      id: allianceMembers.id,
      inGameName: allianceMembers.inGameName,
      battlegroup: allianceMembers.battlegroup,
      role: allianceMembers.role,
      disabledAt: allianceMembers.disabledAt,
      // People are known by their in-game name, the sign-in provider's only when there is none.
      disabledByName: sql<string | null>`coalesce((select o.in_game_name from ${allianceMembers} o
        where o.alliance_id = ${allianceId} and o.user_id = ${allianceMembers.disabledBy}
        order by (o.role = 'officer') desc, o.id limit 1), ${remover.name})`,
      accountName: sql<string | null>`coalesce((select o.in_game_name from ${allianceMembers} o
        where o.alliance_id = ${allianceMembers.allianceId} and o.user_id = ${allianceMembers.userId}
          and o.disabled_at is null order by o.id limit 1), ${users.name})`,
      rosterSize: sql<number>`(select count(*)::int from ${rosterEntries}
        where ${rosterEntries.memberId} = ${allianceMembers.id})`,
    })
    .from(allianceMembers)
    .leftJoin(users, eq(users.id, allianceMembers.userId))
    .leftJoin(remover, eq(remover.id, allianceMembers.disabledBy))
    .where(and(eq(allianceMembers.allianceId, allianceId), isNotNull(allianceMembers.disabledAt)))
    .orderBy(desc(allianceMembers.disabledAt));
  return rows.map((row) => ({ ...row, disabledAt: row.disabledAt! }));
}

/** Every member row an alliance has, disabled ones included: an alliance with any is kept. */
export async function countAllMembers(allianceId: number): Promise<number> {
  return db().$count(allianceMembers, eq(allianceMembers.allianceId, allianceId));
}

export interface DeletedAlliance {
  id: number;
  name: string;
  tag: string;
  archivedAt: Date;
}

/** The deleted alliances, the latest first. Only for the hub admin: the caller checks. */
export async function getDeletedAlliances(): Promise<DeletedAlliance[]> {
  const rows = await db()
    .select({
      id: alliances.id,
      name: alliances.name,
      tag: alliances.tag,
      archivedAt: alliances.archivedAt,
    })
    .from(alliances)
    .where(isNotNull(alliances.archivedAt))
    .orderBy(desc(alliances.archivedAt));
  return rows.flatMap(({ archivedAt, ...row }) => (archivedAt ? [{ ...row, archivedAt }] : []));
}
