"use server";

import { warPlans } from "@mcoc/db/schema";
import { count, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/lib/db";

import { warHref } from "./params";
import { canEditPlans } from "./permissions";
import { bansInputSchema, nodeInputSchema, readPlanData, withNode } from "./plan-schema";

export interface ActionState {
  ok: boolean;
  message?: string | undefined;
  /** Bumped on every successful save, so the form can react to it. */
  savedAt?: number | undefined;
}

const READ_ONLY: ActionState = {
  ok: false,
  message: "Plans are read-only here until accounts arrive.",
};

async function loadData(planId: number) {
  const [row] = await db()
    .select({ data: warPlans.data })
    .from(warPlans)
    .where(eq(warPlans.id, planId))
    .limit(1);
  return row ? readPlanData(row.data) : null;
}

/** Creates the next plan ("Prep 1", "Prep 2"…) and opens it. */
export async function createPlan(): Promise<void> {
  if (!canEditPlans()) return;
  const [{ total } = { total: 0 }] = await db().select({ total: count() }).from(warPlans);
  const [created] = await db()
    .insert(warPlans)
    .values({ name: `Prep ${total + 1}` })
    .returning({ id: warPlans.id });
  revalidatePath("/war");
  if (created) redirect(warHref({ plan: created.id }) as never);
}

/** Saves one node of one battlegroup from the node panel. */
export async function saveNode(_previous: ActionState, formData: FormData): Promise<ActionState> {
  if (!canEditPlans()) return READ_ONLY;
  const parsed = nodeInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Check the fields and try again.",
    };
  }
  const input = parsed.data;
  const data = await loadData(input.planId);
  if (!data) return { ok: false, message: "This plan no longer exists." };

  await db()
    .update(warPlans)
    .set({ data: withNode(data, input), updatedAt: sql`now()` })
    .where(eq(warPlans.id, input.planId));
  revalidatePath("/war");
  return { ok: true, message: `Node ${input.node} saved.`, savedAt: Date.now() };
}

/** Replaces the bans of the war (shared by the three battlegroups). */
export async function saveBans(planId: number, bans: string[]): Promise<ActionState> {
  if (!canEditPlans()) return READ_ONLY;
  const parsed = bansInputSchema.safeParse({ planId, bans: [...new Set(bans)] });
  if (!parsed.success) return { ok: false, message: "Up to six bans." };
  const data = await loadData(parsed.data.planId);
  if (!data) return { ok: false, message: "This plan no longer exists." };
  await db()
    .update(warPlans)
    .set({ data: { ...data, bans: parsed.data.bans }, updatedAt: sql`now()` })
    .where(eq(warPlans.id, parsed.data.planId));
  revalidatePath("/war");
  return { ok: true, savedAt: Date.now() };
}

const tacticSchema = z.object({
  planId: z.coerce.number().int().positive(),
  tactic: z
    .string()
    .trim()
    .max(200)
    .transform((value) => value || undefined),
});

/** Saves the season tactic / global note shown above the map. */
export async function saveTactic(_previous: ActionState, formData: FormData): Promise<ActionState> {
  if (!canEditPlans()) return READ_ONLY;
  const parsed = tacticSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Keep it under 200 characters." };
  const data = await loadData(parsed.data.planId);
  if (!data) return { ok: false, message: "This plan no longer exists." };
  await db()
    .update(warPlans)
    .set({ data: { ...data, tactic: parsed.data.tactic }, updatedAt: sql`now()` })
    .where(eq(warPlans.id, parsed.data.planId));
  revalidatePath("/war");
  return { ok: true, savedAt: Date.now() };
}
