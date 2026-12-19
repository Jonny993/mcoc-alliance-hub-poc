"use server";

import {
  allianceMembers,
  champions,
  DEFENDERS_PER_MEMBER,
  FIXED_BANS,
  MAX_EXTRA_BANS,
  rosterEntries,
  savedDefenseNodes,
  savedDefenses,
  warBans,
  warDefenders,
  wars,
} from "@mcoc/db/schema";
import { and, count, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getAlliance } from "@/features/alliance/queries";
import { db } from "@/lib/db";

import { canPlanDefense } from "./permissions";
import {
  addBanSchema,
  clearBattlegroupSchema,
  createWarSchema,
  importDefenseSchema,
  placeDefenderSchema,
  removeBanSchema,
  removeDefenderSchema,
  saveDefenseSchema,
  savedDefenseIdSchema,
  warIdSchema,
} from "./schema";
import { planImport, type DefenseCandidate } from "./rules";

export interface DefenseActionState {
  ok: boolean;
  message?: string | undefined;
  /** The save was refused only because it needs the user's confirmation. */
  needsConfirmation?: boolean | undefined;
  /** Id of the war just created, so the page can open it. */
  warId?: number | undefined;
}

const READ_ONLY: DefenseActionState = {
  ok: false,
  message: "The defense is read-only here until accounts arrive.",
};
const BAD_INPUT: DefenseActionState = { ok: false, message: "Check the fields and try again." };

function refresh() {
  revalidatePath("/defense");
}

/** Opens a war for the alliance with the chosen tier. */
export async function createWar(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = createWarSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  if (!canPlanDefense()) return READ_ONLY;
  const overview = await getAlliance();
  if (!overview) return { ok: false, message: "Create the alliance in Admin first." };
  const [war] = await db()
    .insert(wars)
    .values({
      allianceId: overview.alliance.id,
      tier: parsed.data.tier,
      name: parsed.data.name ?? null,
    })
    .returning({ id: wars.id });
  refresh();
  return { ok: true, warId: war?.id, message: "War opened." };
}

/** Deletes a war with its defense and bans. The page asks for confirmation before calling this. */
export async function deleteWar(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = warIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!canPlanDefense()) return READ_ONLY;
  await db().delete(wars).where(eq(wars.id, parsed.data.warId));
  refresh();
  return { ok: true, message: "War deleted." };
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
  if (!canPlanDefense()) return READ_ONLY;
  const input = parsed.data;

  const [member] = await db()
    .select({ battlegroup: allianceMembers.battlegroup, allianceId: allianceMembers.allianceId })
    .from(allianceMembers)
    .where(eq(allianceMembers.id, input.memberId))
    .limit(1);
  const [war] = await db().select().from(wars).where(eq(wars.id, input.warId)).limit(1);
  if (!member || !war || member.allianceId !== war.allianceId) {
    return { ok: false, message: "That war or member no longer exists." };
  }
  if (member.battlegroup !== input.battlegroup) {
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
      node: warDefenders.node,
      battlegroup: warDefenders.battlegroup,
      memberId: warDefenders.memberId,
      championId: warDefenders.championId,
    })
    .from(warDefenders)
    .where(
      and(eq(warDefenders.warId, input.warId), eq(warDefenders.battlegroup, input.battlegroup)),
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

  await db()
    .insert(warDefenders)
    .values({
      warId: input.warId,
      battlegroup: input.battlegroup,
      node: input.node,
      memberId: input.memberId,
      championId: input.championId,
      stars: input.stars,
    })
    .onConflictDoUpdate({
      target: [warDefenders.warId, warDefenders.battlegroup, warDefenders.node],
      set: { memberId: input.memberId, championId: input.championId, stars: input.stars },
    });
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
  if (!canPlanDefense()) return READ_ONLY;
  const { warId, battlegroup, node } = parsed.data;
  await db()
    .delete(warDefenders)
    .where(
      and(
        eq(warDefenders.warId, warId),
        eq(warDefenders.battlegroup, battlegroup),
        eq(warDefenders.node, node),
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
  if (!canPlanDefense()) return READ_ONLY;
  await db()
    .delete(warDefenders)
    .where(
      and(
        eq(warDefenders.warId, parsed.data.warId),
        eq(warDefenders.battlegroup, parsed.data.battlegroup),
      ),
    );
  refresh();
  return { ok: true, message: "Battlegroup cleared." };
}

/** Records a champion banned by the opposing alliance: two fixed bans and up to five more. */
export async function addBan(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = addBanSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!canPlanDefense()) return READ_ONLY;
  const { warId, championId, fixed } = parsed.data;
  const [used] = await db()
    .select({ total: count() })
    .from(warBans)
    .where(and(eq(warBans.warId, warId), eq(warBans.fixed, fixed)));
  const limit = fixed ? FIXED_BANS : MAX_EXTRA_BANS;
  if ((used?.total ?? 0) >= limit) {
    return {
      ok: false,
      message: fixed
        ? `A war has ${FIXED_BANS} fixed bans.`
        : `You can add up to ${MAX_EXTRA_BANS} more bans.`,
    };
  }
  const inserted = await db()
    .insert(warBans)
    .values({ warId, championId, fixed })
    .onConflictDoNothing()
    .returning({ id: warBans.id });
  if (inserted.length === 0) return { ok: false, message: "That champion is already banned." };
  refresh();
  return { ok: true, message: "Ban added." };
}

export async function removeBan(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = removeBanSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!canPlanDefense()) return READ_ONLY;
  await db()
    .delete(warBans)
    .where(
      and(eq(warBans.warId, parsed.data.warId), eq(warBans.championId, parsed.data.championId)),
    );
  refresh();
  return { ok: true, message: "Ban removed." };
}

/**
 * Copies a defense from another war or a saved defense into this war, for one battlegroup or all
 * three, replacing what the target already has there. Defenders that no longer fit (the member
 * moved or left, no longer owns the champion, over five per member) are skipped and counted. The
 * page asks for confirmation first when something would be replaced.
 */
export async function importDefense(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = importDefenseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  }
  if (!canPlanDefense()) return READ_ONLY;
  const { warId, source, scope } = parsed.data;
  const [kind, rawId] = source.split(":") as ["war" | "saved", string];
  const sourceId = Number(rawId);

  const [war] = await db().select().from(wars).where(eq(wars.id, warId)).limit(1);
  if (!war) return { ok: false, message: "That war no longer exists." };

  const rows: DefenseCandidate[] =
    kind === "war"
      ? await db()
          .select({
            battlegroup: warDefenders.battlegroup,
            node: warDefenders.node,
            memberId: warDefenders.memberId,
            championId: warDefenders.championId,
            stars: warDefenders.stars,
          })
          .from(warDefenders)
          .innerJoin(wars, eq(wars.id, warDefenders.warId))
          .where(and(eq(warDefenders.warId, sourceId), eq(wars.allianceId, war.allianceId)))
      : await db()
          .select({
            battlegroup: savedDefenseNodes.battlegroup,
            node: savedDefenseNodes.node,
            memberId: savedDefenseNodes.memberId,
            championId: savedDefenseNodes.championId,
            stars: savedDefenseNodes.stars,
          })
          .from(savedDefenseNodes)
          .innerJoin(savedDefenses, eq(savedDefenses.id, savedDefenseNodes.savedDefenseId))
          .where(
            and(
              eq(savedDefenseNodes.savedDefenseId, sourceId),
              eq(savedDefenses.allianceId, war.allianceId),
            ),
          );
  const wanted = scope === "all" ? rows : rows.filter((row) => row.battlegroup === Number(scope));
  if (wanted.length === 0) {
    return { ok: false, message: "There is nothing to import for that selection." };
  }

  const memberIds = [...new Set(wanted.map((row) => row.memberId))];
  const [members, owned] = await Promise.all([
    db()
      .select({ id: allianceMembers.id, battlegroup: allianceMembers.battlegroup })
      .from(allianceMembers)
      .where(
        and(inArray(allianceMembers.id, memberIds), eq(allianceMembers.allianceId, war.allianceId)),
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
  const ownedKeys = new Set(owned.map((e) => `${e.memberId}:${e.championId}:${e.stars}`));
  const plan = planImport(wanted, members, (memberId, championId, stars) =>
    ownedKeys.has(`${memberId}:${championId}:${stars}`),
  );

  const groups = scope === "all" ? [1, 2, 3] : [Number(scope)];
  await db()
    .delete(warDefenders)
    .where(and(eq(warDefenders.warId, warId), inArray(warDefenders.battlegroup, groups)));
  if (plan.accepted.length > 0) {
    await db()
      .insert(warDefenders)
      .values(plan.accepted.map((candidate) => ({ ...candidate, warId })));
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

/** Saves the current defense of a war (all three battlegroups) under a name. */
export async function saveDefense(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = saveDefenseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  }
  if (!canPlanDefense()) return READ_ONLY;
  const [war] = await db().select().from(wars).where(eq(wars.id, parsed.data.warId)).limit(1);
  if (!war) return { ok: false, message: "That war no longer exists." };
  const defenders = await db()
    .select({
      battlegroup: warDefenders.battlegroup,
      node: warDefenders.node,
      memberId: warDefenders.memberId,
      championId: warDefenders.championId,
      stars: warDefenders.stars,
    })
    .from(warDefenders)
    .where(eq(warDefenders.warId, war.id));
  if (defenders.length === 0)
    return { ok: false, message: "This war has no defenders to save yet." };
  const [saved] = await db()
    .insert(savedDefenses)
    .values({ allianceId: war.allianceId, name: parsed.data.name })
    .returning({ id: savedDefenses.id });
  if (!saved) return { ok: false, message: "The defense could not be saved." };
  await db()
    .insert(savedDefenseNodes)
    .values(defenders.map((defender) => ({ ...defender, savedDefenseId: saved.id })));
  refresh();
  return { ok: true, message: `Saved “${parsed.data.name}”.` };
}

/** Deletes a saved defense. The page asks for confirmation first. */
export async function deleteSavedDefense(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = savedDefenseIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return BAD_INPUT;
  if (!canPlanDefense()) return READ_ONLY;
  await db().delete(savedDefenses).where(eq(savedDefenses.id, parsed.data.savedId));
  refresh();
  return { ok: true, message: "Saved defense deleted." };
}
