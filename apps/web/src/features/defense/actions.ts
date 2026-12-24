"use server";

import {
  allianceMembers,
  champions,
  DEFENDERS_PER_MEMBER,
  WAR_NODE_COUNT,
  rosterEntries,
  seasonDefenders,
  seasonGlobals,
  seasonTierSettings,
  seasons,
} from "@mcoc/db/schema";
import { and, eq, inArray, isNotNull, isNull, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getAlliance } from "@/features/alliance/queries";
import { getAccess } from "@/features/auth/access";
import { db } from "@/lib/db";

import { getSeasonGroups } from "@/features/war/players";
import { inGroups } from "@/features/war/rules";

import { canPlanDefense } from "./permissions";
import { getDefenseMembers, getSeasonDefenders } from "./queries";
import { planAutoFill, planImport, type DefenseCandidate } from "./rules";
import {
  clearBattlegroupSchema,
  deleteSeasonSchema,
  globalSchema,
  importDefenseSchema,
  placeDefenderSchema,
  removeDefenderSchema,
  removeGlobalSchema,
  startSeasonSchema,
  updateSeasonSchema,
} from "./schema";

export interface DefenseActionState {
  ok: boolean;
  message?: string | undefined;
  /** The save was refused only because it needs the user's confirmation. */
  needsConfirmation?: boolean | undefined;
}

const READ_ONLY: DefenseActionState = {
  ok: false,
  message: "Only officers can change the defense.",
};
const BAD_INPUT: DefenseActionState = { ok: false, message: "Check the fields and try again." };
const CLOSED: DefenseActionState = {
  ok: false,
  message: "This season is closed: its defense and globals are read-only.",
};

function refresh() {
  revalidatePath("/", "layout");
}

const firstIssue = (error: { issues: { message: string }[] }): DefenseActionState => ({
  ok: false,
  message: error.issues[0]?.message ?? "Check the fields.",
});

/** The season, only when it belongs to the alliance being looked at (it may be closed). */
async function openSeason(seasonId: number) {
  const access = await getAccess();
  if (!access) return undefined;
  const [season] = await db()
    .select()
    .from(seasons)
    .where(and(eq(seasons.id, seasonId), eq(seasons.allianceId, access.allianceId)))
    .limit(1);
  return season;
}

/** Which of the given candidates still fit today, using the members and rosters as they are now. */
async function validCandidates(
  allianceId: number,
  candidates: readonly DefenseCandidate[],
  /** Battlegroups of the war in progress, when the target season has one. */
  groups: ReadonlyMap<number, number> = new Map(),
) {
  if (candidates.length === 0) return planImport([], [], () => false);
  const memberIds = [...new Set(candidates.map((row) => row.memberId))];
  const [members, owned] = await Promise.all([
    db()
      .select({ id: allianceMembers.id, battlegroup: allianceMembers.battlegroup })
      .from(allianceMembers)
      .where(
        and(
          inArray(allianceMembers.id, memberIds),
          eq(allianceMembers.allianceId, allianceId),
          isNull(allianceMembers.disabledAt),
        ),
      ),
    db()
      .select({
        memberId: rosterEntries.memberId,
        championId: rosterEntries.championId,
        stars: rosterEntries.stars,
      })
      .from(rosterEntries)
      .where(inArray(rosterEntries.memberId, memberIds)),
  ]);
  const keys = new Set(owned.map((e) => `${e.memberId}:${e.championId}:${e.stars}`));
  return planImport(candidates, inGroups(members, groups), (m, c, s) => keys.has(`${m}:${c}:${s}`));
}

const candidateColumns = {
  battlegroup: seasonDefenders.battlegroup,
  node: seasonDefenders.node,
  memberId: seasonDefenders.memberId,
  championId: seasonDefenders.championId,
  stars: seasonDefenders.stars,
};

/**
 * Starts a season or an off season: closes the open one and opens the new one with the defense and
 * the globals of the previous season copied in (defenders that no longer fit are left out).
 */
export async function startSeason(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = startSeasonSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const input = parsed.data;
  const overview = await getAlliance();
  if (!overview) return { ok: false, message: "Create the alliance from My alliances first." };
  const allianceId = overview.alliance.id;

  const [duplicate] = await db()
    .select({ id: seasons.id })
    .from(seasons)
    .where(
      and(
        eq(seasons.allianceId, allianceId),
        eq(seasons.number, input.number),
        eq(seasons.kind, input.kind),
      ),
    )
    .limit(1);
  if (duplicate) {
    return {
      ok: false,
      message: `${input.kind === "off_season" ? "The off season after" : "Season"} ${input.number} already exists.`,
    };
  }

  const [open] = await db()
    .select()
    .from(seasons)
    .where(and(eq(seasons.allianceId, allianceId), isNull(seasons.closedAt)))
    .limit(1);
  const [latest] = open
    ? [open]
    : await db()
        .select()
        .from(seasons)
        .where(eq(seasons.allianceId, allianceId))
        .orderBy(sql`${seasons.id} desc`)
        .limit(1);

  if (open) {
    await db()
      .update(seasons)
      .set({ closedAt: sql`now()`, endsOn: open.endsOn ?? sql`current_date` })
      .where(eq(seasons.id, open.id));
  }
  let created: { id: number } | undefined;
  try {
    [created] = await db()
      .insert(seasons)
      .values({
        allianceId,
        number: input.number,
        kind: input.kind,
        startsOn: input.startsOn ?? null,
        endsOn: input.endsOn ?? null,
        plannedWars: input.plannedWars,
        // No war is opened here: the tier stays the previous season's until a war sets it.
        currentTier: latest?.currentTier ?? 1,
        attackersPerMember: latest?.attackersPerMember ?? 3,
      })
      .returning({ id: seasons.id });
  } catch (error) {
    // Put the previous season back so the alliance is never left without an open one.
    if (open) {
      await db().update(seasons).set({ closedAt: null }).where(eq(seasons.id, open.id));
    }
    throw error;
  }
  if (!created) return { ok: false, message: "The season could not be started." };

  let skipped = 0;
  let copied = 0;
  if (latest) {
    const previousDefenders = await db()
      .select(candidateColumns)
      .from(seasonDefenders)
      .where(eq(seasonDefenders.seasonId, latest.id));
    const plan = await validCandidates(allianceId, previousDefenders);
    copied = plan.accepted.length;
    skipped = plan.skipped.length;
    if (plan.accepted.length > 0) {
      await db()
        .insert(seasonDefenders)
        .values(plan.accepted.map((candidate) => ({ ...candidate, seasonId: created.id })));
    }
    const previousGlobals = await db()
      .select()
      .from(seasonGlobals)
      .where(eq(seasonGlobals.seasonId, latest.id));
    if (previousGlobals.length > 0) {
      await db()
        .insert(seasonGlobals)
        .values(
          previousGlobals.map(({ id: _id, seasonId: _seasonId, ...rest }) => ({
            ...rest,
            seasonId: created.id,
          })),
        );
    }
  }
  if (latest) {
    const previousTiers = await db()
      .select()
      .from(seasonTierSettings)
      .where(eq(seasonTierSettings.seasonId, latest.id));
    if (previousTiers.length > 0) {
      await db()
        .insert(seasonTierSettings)
        .values(
          previousTiers.map(({ id: _id, seasonId: _seasonId, ...rest }) => ({
            ...rest,
            seasonId: created.id,
          })),
        );
    }
  }
  refresh();
  return {
    ok: true,
    message:
      latest === undefined
        ? "Season started."
        : `Season started. Copied ${copied} defenders and the globals from the previous one.` +
          (skipped > 0 ? ` ${skipped} defenders were left out because they no longer fit.` : ""),
  };
}

/** Changes the number, kind, dates or planned wars of a season, open or closed. */
export async function updateSeason(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = updateSeasonSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const { seasonId, kind, number, startsOn, endsOn, plannedWars, attackersPerMember } = parsed.data;
  const season = await openSeason(seasonId);
  if (!season) return { ok: false, message: "That season no longer exists." };
  const [duplicate] = await db()
    .select({ id: seasons.id })
    .from(seasons)
    .where(
      and(
        eq(seasons.allianceId, season.allianceId),
        eq(seasons.number, number),
        eq(seasons.kind, kind),
        ne(seasons.id, seasonId),
      ),
    )
    .limit(1);
  if (duplicate) {
    return {
      ok: false,
      message: `${kind === "off_season" ? "The off season after" : "Season"} ${number} already exists.`,
    };
  }
  await db()
    .update(seasons)
    .set({
      kind,
      number,
      startsOn: startsOn ?? null,
      endsOn: endsOn ?? null,
      plannedWars,
      attackersPerMember,
    })
    .where(eq(seasons.id, seasonId));
  refresh();
  return { ok: true, message: "Season saved." };
}

/**
 * Deletes a season with its defense and globals. When it was the open one, the newest remaining
 * season is reopened, so deleting a season started by mistake puts the previous one back. The page
 * asks for confirmation first.
 */
export async function deleteSeason(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = deleteSeasonSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const season = await openSeason(parsed.data.seasonId);
  if (!season) return { ok: false, message: "That season no longer exists." };
  await db().delete(seasons).where(eq(seasons.id, season.id));
  let reopened = false;
  if (!season.closedAt) {
    const [latest] = await db()
      .select({ id: seasons.id })
      .from(seasons)
      .where(eq(seasons.allianceId, season.allianceId))
      .orderBy(sql`${seasons.id} desc`)
      .limit(1);
    if (latest) {
      await db().update(seasons).set({ closedAt: null }).where(eq(seasons.id, latest.id));
      // It is the current defense again: players removed since it was closed leave it.
      await db()
        .delete(seasonDefenders)
        .where(
          and(
            eq(seasonDefenders.seasonId, latest.id),
            inArray(
              seasonDefenders.memberId,
              db()
                .select({ id: allianceMembers.id })
                .from(allianceMembers)
                .where(isNotNull(allianceMembers.disabledAt)),
            ),
          ),
        );
      reopened = true;
    }
  }
  refresh();
  return {
    ok: true,
    message: reopened ? "Season deleted. The previous season is open again." : "Season deleted.",
  };
}

/** Sets the attack or defense global of an open season. */
export async function saveGlobal(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = globalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canPlanDefense())) return READ_ONLY;
  const { seasonId, side, name, tag, championIds, lines } = parsed.data;
  const season = await openSeason(seasonId);
  if (!season) return { ok: false, message: "That season no longer exists." };
  if (season.closedAt) return CLOSED;
  await db()
    .insert(seasonGlobals)
    .values({ seasonId, side, name, tag, championIds, lines })
    .onConflictDoUpdate({
      target: [seasonGlobals.seasonId, seasonGlobals.side],
      set: { name, tag, championIds, lines },
    });
  refresh();
  return { ok: true, message: "Global saved." };
}

/** Removes the global of one side. The page asks for confirmation first. */
export async function removeGlobal(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = removeGlobalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const season = await openSeason(parsed.data.seasonId);
  if (!season) return { ok: false, message: "That season no longer exists." };
  if (season.closedAt) return CLOSED;
  await db()
    .delete(seasonGlobals)
    .where(
      and(
        eq(seasonGlobals.seasonId, parsed.data.seasonId),
        eq(seasonGlobals.side, parsed.data.side),
      ),
    );
  refresh();
  return { ok: true, message: "Global removed." };
}

/**
 * Puts a member's champion on a node of a battlegroup, replacing what was there. A member keeps at
 * most five defenders and never the same champion twice. A champion already on another node of the
 * battlegroup (by another member) is allowed only after the user confirmed it.
 */
export async function placeDefender(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = placeDefenderSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const input = parsed.data;

  const season = await openSeason(input.seasonId);
  const [member] = await db()
    .select({
      id: allianceMembers.id,
      battlegroup: allianceMembers.battlegroup,
      allianceId: allianceMembers.allianceId,
    })
    .from(allianceMembers)
    .where(and(eq(allianceMembers.id, input.memberId), isNull(allianceMembers.disabledAt)))
    .limit(1);
  if (!member || !season || member.allianceId !== season.allianceId) {
    return { ok: false, message: "That season or member no longer exists." };
  }
  if (season.closedAt) return CLOSED;
  // While a war is in progress its battlegroups count, not the ones of today.
  if (inGroups([member], await getSeasonGroups(season.id))[0]?.battlegroup !== input.battlegroup) {
    return { ok: false, message: `That member is not in battlegroup ${input.battlegroup}.` };
  }

  const [owned] = await db()
    .select({ id: rosterEntries.id })
    .from(rosterEntries)
    .where(
      and(
        eq(rosterEntries.memberId, input.memberId),
        eq(rosterEntries.championId, input.championId),
        eq(rosterEntries.stars, input.stars),
      ),
    )
    .limit(1);
  if (!owned) return { ok: false, message: "That member does not have that champion." };

  const others = await db()
    .select({
      node: seasonDefenders.node,
      memberId: seasonDefenders.memberId,
      championId: seasonDefenders.championId,
    })
    .from(seasonDefenders)
    .where(
      and(
        eq(seasonDefenders.seasonId, input.seasonId),
        eq(seasonDefenders.battlegroup, input.battlegroup),
      ),
    );
  const rest = others.filter((row) => row.node !== input.node);

  const mine = rest.filter((row) => row.memberId === input.memberId);
  if (mine.some((row) => row.championId === input.championId)) {
    return { ok: false, message: "That member already has this champion on defense." };
  }
  if (mine.length >= DEFENDERS_PER_MEMBER) {
    return {
      ok: false,
      message: `That member already has ${DEFENDERS_PER_MEMBER} defenders placed.`,
    };
  }
  if (!input.confirmDuplicate && rest.some((row) => row.championId === input.championId)) {
    const [champion] = await db()
      .select({ name: champions.name })
      .from(champions)
      .where(eq(champions.id, input.championId))
      .limit(1);
    return {
      ok: false,
      needsConfirmation: true,
      message: `${champion?.name ?? "This champion"} is already on another node of this battlegroup. Duplicates lower the diversity and the war participation points.`,
    };
  }

  // One statement checks the limit and writes, so two quick saves cannot both slip past five.
  const written = await db().execute<{ id: number }>(sql`
    insert into season_defenders (season_id, battlegroup, node, member_id, champion_id, stars)
    select ${input.seasonId}::int, ${input.battlegroup}::smallint, ${input.node}::smallint,
           ${input.memberId}::int, ${input.championId}::int, ${input.stars}::smallint
    where (
      select count(*) from season_defenders
      where season_id = ${input.seasonId} and battlegroup = ${input.battlegroup}
        and member_id = ${input.memberId} and node <> ${input.node}
    ) < ${DEFENDERS_PER_MEMBER}
    on conflict (season_id, battlegroup, node) do update
      set member_id = excluded.member_id, champion_id = excluded.champion_id, stars = excluded.stars
    returning id`);
  if (written.rows.length === 0) {
    return {
      ok: false,
      message: `That member already has ${DEFENDERS_PER_MEMBER} defenders placed.`,
    };
  }
  refresh();
  return { ok: true, message: "Defender saved." };
}

/** Empties one node. */
export async function removeDefender(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = removeDefenderSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const { seasonId, battlegroup, node } = parsed.data;
  const season = await openSeason(seasonId);
  if (!season) return { ok: false, message: "That season no longer exists." };
  if (season.closedAt) return CLOSED;
  await db()
    .delete(seasonDefenders)
    .where(
      and(
        eq(seasonDefenders.seasonId, seasonId),
        eq(seasonDefenders.battlegroup, battlegroup),
        eq(seasonDefenders.node, node),
      ),
    );
  refresh();
  return { ok: true, message: "Defender removed." };
}

/** Empties the whole map of one battlegroup. The page asks for confirmation first. */
export async function clearBattlegroup(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = clearBattlegroupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const season = await openSeason(parsed.data.seasonId);
  if (!season) return { ok: false, message: "That season no longer exists." };
  if (season.closedAt) return CLOSED;
  await db()
    .delete(seasonDefenders)
    .where(
      and(
        eq(seasonDefenders.seasonId, parsed.data.seasonId),
        eq(seasonDefenders.battlegroup, parsed.data.battlegroup),
      ),
    );
  refresh();
  return { ok: true, message: "Battlegroup cleared." };
}

/**
 * Copies the defense of another season into an open season, for one battlegroup or all three,
 * replacing what the target already has there. Defenders that no longer fit (the member moved or
 * left, no longer owns the champion, over five per member) are skipped and counted. The page asks
 * for confirmation first when something would be replaced.
 */
export async function importDefense(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = importDefenseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const { seasonId, sourceSeasonId, scope } = parsed.data;

  const [target, source] = await Promise.all([openSeason(seasonId), openSeason(sourceSeasonId)]);
  if (!target || !source || target.allianceId !== source.allianceId) {
    return { ok: false, message: "That season no longer exists." };
  }
  if (target.closedAt) return CLOSED;

  const rows = await db()
    .select(candidateColumns)
    .from(seasonDefenders)
    .where(eq(seasonDefenders.seasonId, sourceSeasonId));
  const wanted = scope === "all" ? rows : rows.filter((row) => row.battlegroup === Number(scope));
  if (wanted.length === 0) {
    return { ok: false, message: "There is nothing to import for that selection." };
  }
  const plan = await validCandidates(target.allianceId, wanted, await getSeasonGroups(seasonId));

  const groups = scope === "all" ? [1, 2, 3] : [Number(scope)];
  await db()
    .delete(seasonDefenders)
    .where(
      and(eq(seasonDefenders.seasonId, seasonId), inArray(seasonDefenders.battlegroup, groups)),
    );
  if (plan.accepted.length > 0) {
    await db()
      .insert(seasonDefenders)
      .values(plan.accepted.map((candidate) => ({ ...candidate, seasonId })));
  }
  refresh();
  const skipped = plan.skipped.length;
  return {
    ok: true,
    message:
      `Imported ${plan.accepted.length} defenders.` +
      (skipped > 0
        ? ` ${skipped} skipped: the player moved or left, no longer has that champion, or has more than 5.`
        : ""),
  };
}

/** Fills the empty nodes of one battlegroup at random, see `planAutoFill`. The page asks first. */
export async function autoFillBattlegroup(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = clearBattlegroupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!(await canPlanDefense())) return READ_ONLY;
  const { seasonId, battlegroup } = parsed.data;
  const season = await openSeason(seasonId);
  if (!season) return { ok: false, message: "That season no longer exists." };
  if (season.closedAt) return CLOSED;

  const activeMembers = await db()
    .select({
      id: allianceMembers.id,
      inGameName: allianceMembers.inGameName,
      telegramName: allianceMembers.telegramName,
      battlegroup: allianceMembers.battlegroup,
    })
    .from(allianceMembers)
    .where(
      and(eq(allianceMembers.allianceId, season.allianceId), isNull(allianceMembers.disabledAt)),
    );
  const groupMembers = inGroups(activeMembers, await getSeasonGroups(seasonId)).filter(
    (member) => member.battlegroup === battlegroup,
  );
  const [members, defenders] = await Promise.all([
    getDefenseMembers(groupMembers),
    getSeasonDefenders(seasonId).then((all) => all.filter((d) => d.battlegroup === battlegroup)),
  ]);
  const taken = new Set(defenders.map((defender) => defender.node));
  const empty = Array.from({ length: WAR_NODE_COUNT }, (_, i) => i + 1).filter(
    (node) => !taken.has(node),
  );
  const plan = planAutoFill(members, defenders, empty);
  if (plan.length === 0) {
    return {
      ok: false,
      message:
        "Nothing to add: no empty node, or no member has a champion left that adds no duplicate.",
    };
  }
  await db()
    .insert(seasonDefenders)
    .values(plan.map((placement) => ({ seasonId, battlegroup, ...placement })))
    .onConflictDoNothing();
  refresh();
  return {
    ok: true,
    message: `${plan.length} defender${plan.length === 1 ? "" : "s"} added at random.`,
  };
}
