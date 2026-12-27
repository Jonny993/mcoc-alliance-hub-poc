"use server";

import {
  allianceMembers,
  champions,
  rosterEntries,
  seasonDefenders,
  seasons,
  warNodeDeaths,
  warNodes,
  warPlayers,
  warTeamChampions,
  wars,
} from "@mcoc/db/schema";
import { attackEnd } from "@mcoc/game-data/calendar";
import { and, eq, inArray, isNull, max, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getAlliance } from "@/features/alliance/queries";
import { getAccess } from "@/features/auth/access";
import { getCurrentMatchmaking } from "@/features/calendar/sync";
import type { DefenseActionState } from "@/features/defense/actions";
import {
  applyEndTime,
  getEndEarly,
  saveEndEarly,
  usualAttackEnd,
} from "@/features/calendar/end-time";
import { canPlanDefense } from "@/features/defense/permissions";
import { db } from "@/lib/db";

import { createWar } from "./create";
import { getTierSettings } from "./queries";
import { bannedSet, isWarClosed, timesFromRemaining } from "./rules";
import { MAX_END_EARLY_MINUTES, minutesEarly } from "./war-end";
import {
  clearWarBattlegroupSchema,
  clearWarNodeSchema,
  deleteWarSchema,
  openWarSchema,
  recordResultSchema,
  reopenWarSchema,
  saveWarDefendersSchema,
  saveWarNodeSchema,
  saveWarTeamSchema,
  startAttackSchema,
  timeLeftSchema,
  updateWarSchema,
} from "./schema";

const READ_ONLY: DefenseActionState = {
  ok: false,
  message: "Only officers can change the war plan.",
};
const BAD_INPUT: DefenseActionState = { ok: false, message: "Check the fields and try again." };
const CLOSED: DefenseActionState = {
  ok: false,
  message: "This season is closed: its wars are read-only.",
};

const WAR_CLOSED: DefenseActionState = {
  ok: false,
  message: "This war is closed: reopen it to change it.",
};

const firstIssue = (error: { issues: { message: string }[] }): DefenseActionState => ({
  ok: false,
  message: error.issues[0]?.message ?? "Check the fields.",
});

function refresh() {
  revalidatePath("/", "layout");
}

/** A war with its season, or nothing when it no longer exists. */
async function findWar(warId: number) {
  const access = await getAccess();
  if (!access) return undefined;
  const [row] = await db()
    .select({ war: wars, season: seasons })
    .from(wars)
    .innerJoin(seasons, eq(seasons.id, wars.seasonId))
    .where(and(eq(wars.id, warId), eq(seasons.allianceId, access.allianceId)))
    .limit(1);
  if (!row) return undefined;
  const siblings = await db()
    .select({ number: wars.number })
    .from(wars)
    .where(eq(wars.seasonId, row.season.id));
  const seasonClosed = row.season.closedAt !== null;
  const latest = siblings.every((other) => other.number <= row.war.number);
  const closed = isWarClosed(
    { number: row.war.number, reopened: row.war.reopenedAt !== null },
    siblings,
    seasonClosed,
  );
  return { ...row, latest, closed };
}

/** Why a war cannot be changed, when it cannot. */
function locked(found: { closed: boolean; season: { closedAt: Date | null } }) {
  if (!found.closed) return undefined;
  return found.season.closedAt ? CLOSED : WAR_CLOSED;
}

/** The battlegroup a member plays in during a war; undefined for someone who is not in it. */
async function warBattlegroup(warId: number, memberId: number): Promise<number | undefined> {
  const [row] = await db()
    .select({ battlegroup: warPlayers.battlegroup })
    .from(warPlayers)
    .where(and(eq(warPlayers.warId, warId), eq(warPlayers.memberId, memberId)))
    .limit(1);
  return row?.battlegroup;
}

/** Opens the next war of the open season with the chosen tier; the season keeps that tier. */
export async function openWar(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = openWarSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const { seasonId, tier, opponent, opponentTag, previousResult } = parsed.data;
  const overview = await getAlliance();
  const [season] = await db().select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!overview || !season || season.allianceId !== overview.alliance.id) {
    return { ok: false, message: "That season no longer exists." };
  }
  if (season.closedAt) return CLOSED;
  const [last] = await db()
    .select({ number: max(wars.number) })
    .from(wars)
    .where(eq(wars.seasonId, seasonId));
  const number = (last?.number ?? 0) + 1;
  const now = new Date();
  const opensAt = await getCurrentMatchmaking(season);
  // One war per matchmaking time: a second one opened by hand is outside the calendar.
  const [taken] = opensAt
    ? await db()
        .select({ id: wars.id })
        .from(wars)
        .where(and(eq(wars.seasonId, seasonId), eq(wars.matchmakingAt, opensAt)))
        .limit(1)
    : [];
  const matchmakingAt = taken ? null : (opensAt ?? null);
  try {
    await createWar(seasonId, {
      number,
      tier,
      opponent,
      opponentTag,
      matchmakingAt,
      // An officer who opens a war by hand does it because the attack is on.
      attackStartedAt: now,
      attackEndsAt: matchmakingAt
        ? usualAttackEnd(matchmakingAt, await getEndEarly(season.allianceId))
        : attackEnd(now, null),
    });
  } catch (error) {
    console.error("War not opened", error);
    return { ok: false, message: "The war could not be opened. Try again." };
  }
  if (previousResult && last?.number) {
    await db()
      .update(wars)
      .set({ result: previousResult })
      .where(and(eq(wars.seasonId, seasonId), eq(wars.number, last.number)));
  }
  refresh();
  return { ok: true, message: "War opened." };
}

/** Opens a closed war again, to complete it, or closes it back. Asked for confirmation first. */
export async function reopenWar(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = reopenWarSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const { warId, reopen } = parsed.data;
  const found = await findWar(warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  if (found.season.closedAt) return CLOSED;
  await db()
    .update(wars)
    .set({ reopenedAt: reopen ? sql`now()` : null })
    .where(eq(wars.id, warId));
  refresh();
  return { ok: true, message: reopen ? "War reopened." : "War closed." };
}

/** Changes the tier, the opposing alliance and the opposing bans of a war. */
export async function updateWar(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = updateWarSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const {
    warId,
    tier,
    opponent,
    opponentTag,
    result,
    bannedIds,
    endsInHours,
    endsInMinutes,
    endsInShown,
    endsAt,
    keepEndTime,
  } = parsed.data;
  // Left as they were filled in, they say nothing new: saving them would move the end.
  const untouched =
    (endsInHours === "" && endsInMinutes === "") ||
    `${endsInHours}:${endsInMinutes}` === endsInShown;
  const found = await findWar(warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;
  // The time left wins over the clock time when both were changed.
  const early = keepEndTime && endsAt ? minutesEarly(new Date(endsAt)) : undefined;
  if (early !== undefined && early > MAX_END_EARLY_MINUTES) {
    return {
      ok: false,
      message: "For the next wars choose a time in the 12 hours up to matchmaking time.",
    };
  }
  await db()
    .update(wars)
    .set({
      tier,
      opponent,
      opponentTag,
      result,
      bannedIds,
      ...(untouched
        ? endsAt
          ? { attackEndsAt: new Date(endsAt), attackEndsConfirmed: true }
          : {}
        : {
            ...timesFromRemaining(found.war, Number(endsInHours), Number(endsInMinutes)),
            attackEndsConfirmed: true,
          }),
    })
    .where(eq(wars.id, warId));
  if (early !== undefined) {
    await saveEndEarly(found.season.allianceId, early);
    await applyEndTime(found.season.allianceId, early);
  }
  // Only the war in progress says which tier the alliance is in.
  if (found.latest) {
    await db().update(seasons).set({ currentTier: tier }).where(eq(seasons.id, found.season.id));
  }
  refresh();
  return { ok: true, message: "War saved." };
}

/** Deletes a war with everything planned in it. The page asks for confirmation first. */
export async function deleteWar(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = deleteWarSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const found = await findWar(parsed.data.warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;
  await db().delete(wars).where(eq(wars.id, parsed.data.warId));
  refresh();
  return { ok: true, message: "War deleted." };
}

/** An officer says the attack is on, which starts the reminders. */
export async function startAttack(warId: number): Promise<DefenseActionState> {
  const parsed = startAttackSchema.safeParse({ warId });
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const found = await findWar(parsed.data.warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;
  const now = new Date();
  await db()
    .update(wars)
    // A war of the calendar already has its end: saying the attack is on does not move it.
    .set({
      attackStartedAt: now,
      attackEndsAt: found.war.attackEndsAt ?? attackEnd(now, found.war.matchmakingAt),
    })
    .where(and(eq(wars.id, parsed.data.warId), isNull(wars.attackStartedAt)));
  refresh();
  return { ok: true, message: "Attack started." };
}

/** Sets the end of the attack from the time left an officer reads in the game. */
export async function setTimeLeft(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = timeLeftSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const { warId, hours, minutes } = parsed.data;
  const found = await findWar(warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;
  await db()
    .update(wars)
    .set({ ...timesFromRemaining(found.war, hours, minutes), attackEndsConfirmed: true })
    .where(eq(wars.id, warId));
  refresh();
  return { ok: true, message: "End of the attack saved." };
}

/**
 * Records how a war ended. Unlike the other changes it also works on a war the next one has
 * already closed: the calendar may open that one before anybody entered.
 */
export async function recordResult(warId: number, result: string): Promise<DefenseActionState> {
  const parsed = recordResultSchema.safeParse({ warId, result });
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const found = await findWar(parsed.data.warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  if (found.season.closedAt) return CLOSED;
  await db()
    .update(wars)
    .set({ result: parsed.data.result })
    .where(and(eq(wars.id, parsed.data.warId), isNull(wars.result)));
  refresh();
  return { ok: true, message: "Result saved." };
}

/** Removes the rows of a war that hold nothing any more. */
async function dropEmptyNodes(warId: number) {
  await db()
    .delete(warNodes)
    .where(
      and(
        eq(warNodes.warId, warId),
        sql`${warNodes.defenderChampionId} is null`,
        sql`${warNodes.attackerMemberId} is null`,
        // A counter without a player is something too.
        sql`${warNodes.attackerChampionId} is null`,
        eq(warNodes.strategy, ""),
        eq(warNodes.videoUrl, ""),
        sql`not exists (select 1 from ${warNodeDeaths} where ${warNodeDeaths.warNodeId} = ${warNodes.id})`,
      ),
    );
}

/**
 * Saves the team one member brings to a war in one go: champions that join it without a node (they
 * must be theirs, not on defense, not banned, and within the champions allowed per member),
 * champions that leave it, and nodes the member no longer fights on (the counter stays planned).
 */
export async function saveWarTeam(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = saveWarTeamSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const { warId, battlegroup, memberId, add, remove, leave } = parsed.data;
  const found = await findWar(warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;

  const [member] = await db()
    .select({
      allianceId: allianceMembers.allianceId,
      disabledAt: allianceMembers.disabledAt,
    })
    .from(allianceMembers)
    .where(eq(allianceMembers.id, memberId))
    .limit(1);
  if (
    !member ||
    member.allianceId !== found.season.allianceId ||
    (await warBattlegroup(warId, memberId)) !== battlegroup
  ) {
    return { ok: false, message: `That member is not in battlegroup ${battlegroup}.` };
  }

  if (add.length > 0 && member.disabledAt) {
    return { ok: false, message: "That member was removed: they cannot be given new champions." };
  }

  if (add.length > 0) {
    const owned = await db()
      .selectDistinct({ id: rosterEntries.championId })
      .from(rosterEntries)
      .where(and(eq(rosterEntries.memberId, memberId), inArray(rosterEntries.championId, add)));
    if (owned.length !== new Set(add).size) {
      return { ok: false, message: "That member does not have one of those champions." };
    }
    const [onDefense] = await db()
      .select({ id: seasonDefenders.id })
      .from(seasonDefenders)
      .where(
        and(
          eq(seasonDefenders.seasonId, found.season.id),
          eq(seasonDefenders.memberId, memberId),
          inArray(seasonDefenders.championId, add),
        ),
      )
      .limit(1);
    if (onDefense) {
      return { ok: false, message: "One of those champions is on the member's defense." };
    }
    const settings = (await getTierSettings(found.season.id)).find(
      (row) => row.tier === found.war.tier,
    );
    const banned = bannedSet(
      settings?.fixedBanIds ?? [],
      found.war.bannedIds,
      settings?.immuneIds ?? [],
    );
    if (add.some((championId) => banned.has(championId))) {
      return { ok: false, message: "One of those champions is banned in this war." };
    }

    const assigned = await db()
      .select({ node: warNodes.node, championId: warNodes.attackerChampionId })
      .from(warNodes)
      .where(and(eq(warNodes.warId, warId), eq(warNodes.attackerMemberId, memberId)));
    const team = await teamChampionIds(warId, memberId);
    const brought = new Set([
      ...assigned.filter((row) => !leave.includes(row.node)).map((row) => row.championId),
      ...team.filter((championId) => !remove.includes(championId)),
      ...add,
    ]);
    if (brought.size > found.season.attackersPerMember) {
      return {
        ok: false,
        message: `A member brings at most ${found.season.attackersPerMember} different champions.`,
      };
    }
  }

  const ofMember = and(eq(warTeamChampions.warId, warId), eq(warTeamChampions.memberId, memberId));
  // One transaction: the team is saved whole or not at all.
  await db().batch([
    db()
      .delete(warTeamChampions)
      .where(and(ofMember, inArray(warTeamChampions.championId, remove))),
    db()
      .update(warNodes)
      .set({
        attackerMemberId: null,
        // Without stars the champion was only known through its player: there is no counter to keep.
        attackerChampionId: sql`case when ${warNodes.attackerStars} is null then null else ${warNodes.attackerChampionId} end`,
      })
      .where(
        and(
          eq(warNodes.warId, warId),
          eq(warNodes.battlegroup, battlegroup),
          eq(warNodes.attackerMemberId, memberId),
          inArray(warNodes.node, leave),
        ),
      ),
    ...(add.length > 0
      ? [
          db()
            .insert(warTeamChampions)
            .values(add.map((championId) => ({ warId, memberId, championId })))
            .onConflictDoNothing(),
        ]
      : []),
  ]);
  await dropEmptyNodes(warId);
  refresh();
  return { ok: true, message: "Team saved." };
}

/** Champions added to a member's team in a war. */
async function teamChampionIds(warId: number, memberId: number): Promise<number[]> {
  const rows = await db()
    .select({ championId: warTeamChampions.championId })
    .from(warTeamChampions)
    .where(and(eq(warTeamChampions.warId, warId), eq(warTeamChampions.memberId, memberId)));
  return rows.map((row) => row.championId);
}

/**
 * Saves one node of a battlegroup: the opposing defender, the attacker we plan (member, champion
 * and stars) and the notes. The attacker must be in that battlegroup, own the champion, not have it
 * on defense, not be banned (unless immune) and not exceed the champions allowed per member.
 */
export async function saveWarNode(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = saveWarNodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const input = parsed.data;
  const found = await findWar(input.warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;

  const { attackerMemberId, attackerChampionId, attackerStars } = input;
  /** The player is optional: a counter can be planned before anyone is chosen to bring it. */
  const hasAttacker = attackerChampionId !== undefined && attackerStars !== undefined;
  if (!hasAttacker && (attackerMemberId || attackerChampionId || attackerStars)) {
    return { ok: false, message: "Choose the champion before the player." };
  }

  if (hasAttacker && attackerMemberId === undefined) {
    const settings = (await getTierSettings(found.season.id)).find(
      (row) => row.tier === found.war.tier,
    );
    const banned = bannedSet(
      settings?.fixedBanIds ?? [],
      found.war.bannedIds,
      settings?.immuneIds ?? [],
    );
    if (banned.has(attackerChampionId)) {
      return { ok: false, message: "That champion is banned in this war." };
    }
  }

  // What was planned before stays, even if it could not be chosen today (a player since disabled).
  const [planned] = await db()
    .select({
      memberId: warNodes.attackerMemberId,
      championId: warNodes.attackerChampionId,
      stars: warNodes.attackerStars,
      disabledAt: allianceMembers.disabledAt,
    })
    .from(warNodes)
    .leftJoin(allianceMembers, eq(allianceMembers.id, warNodes.attackerMemberId))
    .where(
      and(
        eq(warNodes.warId, input.warId),
        eq(warNodes.battlegroup, input.battlegroup),
        eq(warNodes.node, input.node),
      ),
    )
    .limit(1);
  const group =
    attackerMemberId === undefined
      ? undefined
      : await warBattlegroup(input.warId, attackerMemberId);
  const keptAsPlanned =
    (Boolean(planned?.disabledAt) || group !== input.battlegroup) &&
    planned?.memberId === attackerMemberId &&
    planned?.championId === attackerChampionId &&
    planned?.stars === attackerStars;

  if (hasAttacker && attackerMemberId !== undefined && !keptAsPlanned) {
    const [member] = await db()
      .select({
        allianceId: allianceMembers.allianceId,
        disabledAt: allianceMembers.disabledAt,
      })
      .from(allianceMembers)
      .where(eq(allianceMembers.id, attackerMemberId))
      .limit(1);
    if (!member || member.allianceId !== found.season.allianceId) {
      return { ok: false, message: "That member no longer exists." };
    }
    if (member.disabledAt) {
      return { ok: false, message: "That member was removed: they cannot be given new fights." };
    }
    if (group !== input.battlegroup) {
      return { ok: false, message: `That member is not in battlegroup ${input.battlegroup}.` };
    }
    const [owned] = await db()
      .select({ id: rosterEntries.id })
      .from(rosterEntries)
      .where(
        and(
          eq(rosterEntries.memberId, attackerMemberId),
          eq(rosterEntries.championId, attackerChampionId),
          eq(rosterEntries.stars, attackerStars),
        ),
      )
      .limit(1);
    if (!owned) return { ok: false, message: "That member does not have that champion." };

    const [onDefense] = await db()
      .select({ id: seasonDefenders.id })
      .from(seasonDefenders)
      .where(
        and(
          eq(seasonDefenders.seasonId, found.season.id),
          eq(seasonDefenders.memberId, attackerMemberId),
          eq(seasonDefenders.championId, attackerChampionId),
        ),
      )
      .limit(1);
    if (onDefense) {
      return { ok: false, message: "That champion is on the member's defense." };
    }

    const settings = (await getTierSettings(found.season.id)).find(
      (row) => row.tier === found.war.tier,
    );
    const banned = bannedSet(
      settings?.fixedBanIds ?? [],
      found.war.bannedIds,
      settings?.immuneIds ?? [],
    );
    if (banned.has(attackerChampionId)) {
      return { ok: false, message: "That champion is banned in this war." };
    }

    const brought = await db()
      .select({
        node: warNodes.node,
        championId: warNodes.attackerChampionId,
      })
      .from(warNodes)
      .where(and(eq(warNodes.warId, input.warId), eq(warNodes.attackerMemberId, attackerMemberId)));
    const distinct = new Set([
      ...brought.filter((row) => row.node !== input.node).map((row) => row.championId),
      ...(await teamChampionIds(input.warId, attackerMemberId)),
    ]);
    if (!distinct.has(attackerChampionId) && distinct.size >= found.season.attackersPerMember) {
      return {
        ok: false,
        message: `That member already brings ${found.season.attackersPerMember} different champions.`,
      };
    }
  }

  const values = {
    defenderChampionId: input.defenderChampionId ?? null,
    attackerMemberId: hasAttacker ? (attackerMemberId ?? null) : null,
    attackerChampionId: hasAttacker ? attackerChampionId : null,
    attackerStars: hasAttacker ? attackerStars : null,
    strategy: input.strategy,
    videoUrl: input.videoUrl,
  };
  const [saved] = await db()
    .insert(warNodes)
    .values({ warId: input.warId, battlegroup: input.battlegroup, node: input.node, ...values })
    .onConflictDoUpdate({
      target: [warNodes.warId, warNodes.battlegroup, warNodes.node],
      set: values,
    })
    .returning({ id: warNodes.id });
  if (input.deaths && saved) {
    await db().delete(warNodeDeaths).where(eq(warNodeDeaths.warNodeId, saved.id));
    if (input.deaths.length > 0) {
      await db()
        .insert(warNodeDeaths)
        .values(input.deaths.map((entry) => ({ warNodeId: saved.id, ...entry })));
    }
  }
  await dropEmptyNodes(input.warId);
  refresh();
  return { ok: true, message: "Node saved." };
}

/** Empties a node: defender, attacker and notes. The page asks for confirmation first. */
export async function clearWarNode(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = clearWarNodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const found = await findWar(parsed.data.warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;
  await db()
    .delete(warNodes)
    .where(
      and(
        eq(warNodes.warId, parsed.data.warId),
        eq(warNodes.battlegroup, parsed.data.battlegroup),
        eq(warNodes.node, parsed.data.node),
      ),
    );
  refresh();
  return { ok: true, message: "Node cleared." };
}

/** Empties a whole battlegroup of a war. The page asks for confirmation first. */
export async function clearWarBattlegroup(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = clearWarBattlegroupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const found = await findWar(parsed.data.warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;
  await db()
    .delete(warNodes)
    .where(
      and(eq(warNodes.warId, parsed.data.warId), eq(warNodes.battlegroup, parsed.data.battlegroup)),
    );
  await db()
    .delete(warTeamChampions)
    .where(
      and(
        eq(warTeamChampions.warId, parsed.data.warId),
        inArray(
          warTeamChampions.memberId,
          db()
            .select({ id: warPlayers.memberId })
            .from(warPlayers)
            .where(
              and(
                eq(warPlayers.warId, parsed.data.warId),
                eq(warPlayers.battlegroup, parsed.data.battlegroup),
              ),
            ),
        ),
      ),
    );
  refresh();
  return { ok: true, message: "Battlegroup cleared." };
}

/**
 * Quick fill: saves the opposing defenders of several nodes of a battlegroup at once. Only the
 * defender is written: attackers, notes, videos and deaths of the nodes are never touched. A null
 * champion clears the defender of that node; nodes that are not sent stay as they are.
 */
export async function saveWarDefenders(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = saveWarDefendersSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const { warId, battlegroup, picks } = parsed.data;
  const found = await findWar(warId);
  if (!found) return { ok: false, message: "That war no longer exists." };
  const refused = locked(found);
  if (refused) return refused;

  const ids = [...new Set(picks.flatMap((pick) => (pick.championId ? [pick.championId] : [])))];
  if (ids.length > 0) {
    const known = await db()
      .select({ id: champions.id })
      .from(champions)
      .where(inArray(champions.id, ids));
    if (known.length !== ids.length) {
      return { ok: false, message: "A champion no longer exists. Reload the page." };
    }
  }

  await db()
    .insert(warNodes)
    .values(
      picks.map((pick) => ({
        warId,
        battlegroup,
        node: pick.node,
        defenderChampionId: pick.championId,
      })),
    )
    .onConflictDoUpdate({
      target: [warNodes.warId, warNodes.battlegroup, warNodes.node],
      set: { defenderChampionId: sql`excluded.defender_champion_id` },
    });
  await dropEmptyNodes(warId);
  refresh();
  return { ok: true, message: "Defenders saved." };
}
