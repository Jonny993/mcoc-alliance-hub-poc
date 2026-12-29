import "server-only";

import {
  allianceAccounts,
  allianceMembers,
  MAX_ALLIANCE_MEMBERS,
  MAX_PLAYERS_PER_ACCOUNT,
  MEMBERS_PER_BATTLEGROUP,
  rosterEntries,
} from "@mcoc/db/schema";
import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";

import type { CopyTarget } from "./copy-plan";

/*
 * Copying players into another alliance. Nothing of the source changes. The HTTP driver has no
 * transactions, so the copy is one statement that checks its own rules: it happens whole or not at all.
 */

/** Everybody in the alliance, removed or not, and how many champions each one has. */
export async function getCopyTargets(
  allianceId: number,
): Promise<(CopyTarget & { roster: number })[]> {
  const rows = await db()
    .select({
      id: allianceMembers.id,
      inGameName: allianceMembers.inGameName,
      userId: allianceMembers.userId,
      battlegroup: allianceMembers.battlegroup,
      disabledAt: allianceMembers.disabledAt,
      roster: sql<number>`(select count(*)::int from ${rosterEntries} e where e.member_id = ${allianceMembers.id})`,
    })
    .from(allianceMembers)
    .where(eq(allianceMembers.allianceId, allianceId));
  return rows.map(({ disabledAt, ...row }) => ({ ...row, disabled: disabledAt !== null }));
}

/** How many champions each given member has. */
export async function getRosterSizes(
  memberIds: readonly number[],
): Promise<Record<number, number>> {
  if (memberIds.length === 0) return {};
  const rows = await db().execute<{ member_id: number; n: number }>(sql`
    select member_id, count(*)::int as n from ${rosterEntries}
    where member_id in (${sql.join(
      memberIds.map((id) => sql`${id}`),
      sql`, `,
    )})
    group by member_id
  `);
  return Object.fromEntries(rows.rows.map((row) => [row.member_id, row.n]));
}

export interface CopyChoice {
  memberId: number;
  battlegroup: number;
}

/**
 * Copies the chosen active players of `fromId` into `toId`, each into the battlegroup chosen for
 * them: name, role, roster and account link. A player who is a removed player of the
 * destination (same account, or same name with no account) comes back there instead, and the roster they had is replaced. Returns
 * how many players were copied; 0 when a rule failed and nothing was changed.
 */
export async function copyPlayers(input: {
  fromId: number;
  toId: number;
  choices: readonly CopyChoice[];
  byUserId: string | null;
}): Promise<number> {
  const { fromId, toId, choices, byUserId } = input;
  if (choices.length === 0) return 0;
  const requested = sql.join(
    choices.map((c) => sql`(${c.memberId}::int, ${c.battlegroup}::smallint)`),
    sql`, `,
  );
  const m = allianceMembers;
  const result = await db().execute<{ n: number }>(sql`
    with req(id, bg) as (values ${requested}),
    src as (
      select s.id, s.in_game_name, s.telegram_name, s.role, s.user_id, r.bg
      from ${m} s join req r on r.id = s.id
      where s.alliance_id = ${fromId} and s.disabled_at is null
    ),
    active as (
      select battlegroup from ${m} where alliance_id = ${toId} and disabled_at is null
    ),
    -- a removed player of the destination: the same account, else the same name with no account
    back as (
      select distinct on (s.id) s.id as src_id, t.id as target_id
      from src s join ${m} t
        on t.alliance_id = ${toId} and t.disabled_at is not null
        and ((s.user_id is not null and t.user_id = s.user_id
              and (lower(t.in_game_name) = lower(s.in_game_name)
                or (select count(*) from ${m} x
                    where x.alliance_id = ${toId} and x.user_id = s.user_id) = 1))
          or (t.user_id is null and lower(t.in_game_name) = lower(s.in_game_name)))
      order by s.id, (t.user_id is not null) desc
    ),
    ok as (
      select (select count(*) from src) = ${choices.length}
        and not exists (
          select 1 from src s
          where s.user_id is not null
            and (select count(*) from ${m} t where t.alliance_id = ${toId}
                  and t.disabled_at is null and t.user_id = s.user_id)
              + (select count(*) from src o where o.user_id = s.user_id)
              > ${MAX_PLAYERS_PER_ACCOUNT})
        and not exists (
          select 1 from src s join ${m} t on t.alliance_id = ${toId}
            and lower(t.in_game_name) = lower(s.in_game_name)
          where s.id not in (select src_id from back))
        and (select count(*) from active) + (select count(*) from src) <= ${MAX_ALLIANCE_MEMBERS}
        and not exists (
          select 1 from (select bg, count(*) as c from src group by bg) g
          where g.c + (select count(*) from active where battlegroup = g.bg) > ${MEMBERS_PER_BATTLEGROUP})
        as good
    ),
    revived as (
      update ${m} t
      set disabled_at = null, disabled_by = null, user_id = coalesce(s.user_id, t.user_id),
          telegram_name = s.telegram_name, role = s.role,
          officer_appointed_by = case when s.role = 'officer' then ${byUserId}::text end,
          battlegroup = s.bg, updated_at = now()
      from src s join back b on b.src_id = s.id
      where t.id = b.target_id and (select good from ok)
      returning t.id as dest_id, s.id as src_id
    ),
    created as (
      insert into ${m} (alliance_id, in_game_name, telegram_name, battlegroup, role, user_id,
        officer_appointed_by)
      select ${toId}, s.in_game_name, s.telegram_name, s.bg, s.role, s.user_id,
        case when s.role = 'officer' then ${byUserId}::text end
      from src s
      where (select good from ok) and s.id not in (select src_id from back)
      returning id, in_game_name
    ),
    pairs as (
      select dest_id, src_id from revived
      union all
      select c.id, s.id from created c join src s on lower(s.in_game_name) = lower(c.in_game_name)
    ),
    joined as (
      insert into ${allianceAccounts} (alliance_id, user_id)
      select ${toId}, s.user_id from src s
      where s.user_id is not null and (select good from ok)
      on conflict do nothing
    ),
    pruned as (
      delete from ${rosterEntries} e using pairs p
      where e.member_id = p.dest_id and not exists (
        select 1 from ${rosterEntries} o
        where o.member_id = p.src_id and o.champion_id = e.champion_id and o.stars = e.stars)
    ),
    copied as (
      insert into ${rosterEntries} (member_id, champion_id, stars, rank, signature, ascension,
        rank_estimated, signature_estimated)
      select p.dest_id, o.champion_id, o.stars, o.rank, o.signature, o.ascension,
        o.rank_estimated, o.signature_estimated
      from pairs p join ${rosterEntries} o on o.member_id = p.src_id
      on conflict (member_id, champion_id, stars) do update
      set rank = excluded.rank, signature = excluded.signature, ascension = excluded.ascension,
          rank_estimated = excluded.rank_estimated,
          signature_estimated = excluded.signature_estimated, updated_at = now()
    )
    select count(*)::int as n from pairs
  `);
  return result.rows[0]?.n ?? 0;
}
