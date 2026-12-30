"use server";

import {
  notificationMutedAlliances,
  notificationOptOuts,
  notifications,
  pushSubscriptions,
} from "@mcoc/db/schema";
import { and, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getAccess, getMyAlliances, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { appOrigin, getSessionId, getSessionUser } from "@/features/auth/session";
import { getAlliance } from "@/features/alliance/queries";
import { seasonLabel } from "@/features/defense/types";
import { warLabel } from "@/features/war/types";
import { db } from "@/lib/db";

import { optionalKinds, planKinds, warKinds } from "./kinds";
import { planBody, planTitle, tagged } from "./messages";
import { notify } from "./notify";
import { claimSend, findOpenPlan, getPlanGroups, planSubject, releaseSend } from "./plans";
import { pushPublicKey, sendTest } from "./push";
import { subscriptionSchema, type SubscriptionInput } from "./subscription";

/** Marks as read one notification, or everything up to the newest one the list showed. */
export async function markRead(input: { id: number } | { upTo: number }): Promise<void> {
  const id = z.number().int().positive();
  const parsed = z.union([z.object({ id }), z.object({ upTo: id })]).safeParse(input);
  const user = await getSessionUser();
  if (!parsed.success || !user) return;
  await db()
    .update(notifications)
    .set({ readAt: sql`now()` })
    .where(
      and(
        eq(notifications.userId, user.id),
        isNull(notifications.readAt),
        "id" in parsed.data
          ? eq(notifications.id, parsed.data.id)
          : lte(notifications.id, parsed.data.upTo),
      ),
    );
}

/** Deletes one notification of the signed-in account, for good. */
export async function removeNotification(id: number): Promise<boolean> {
  const parsed = z.number().int().positive().safeParse(id);
  const user = await getSessionUser();
  if (!parsed.success || !user) return false;
  const removed = await db()
    .delete(notifications)
    .where(and(eq(notifications.id, parsed.data), eq(notifications.userId, user.id)))
    .returning({ id: notifications.id });
  return removed.length > 0;
}

/** Turns a kind of notification on or off for the signed-in account. */
export async function setKind(kind: string, on: boolean): Promise<boolean> {
  const parsed = z.object({ kind: z.enum(optionalKinds), on: z.boolean() }).safeParse({ kind, on });
  const user = await getSessionUser();
  if (!parsed.success || !user) return false;
  const row = { userId: user.id, kind: parsed.data.kind };
  if (parsed.data.on) {
    await db()
      .delete(notificationOptOuts)
      .where(
        and(eq(notificationOptOuts.userId, row.userId), eq(notificationOptOuts.kind, row.kind)),
      );
  } else {
    await db().insert(notificationOptOuts).values(row).onConflictDoNothing();
  }
  return true;
}

/** Turns everything of one alliance on or off for the signed-in account. */
export async function setAllianceAlerts(allianceId: number, on: boolean): Promise<boolean> {
  const parsed = z
    .object({ allianceId: z.number().int().positive(), on: z.boolean() })
    .safeParse({ allianceId, on });
  const user = await getSessionUser();
  if (!parsed.success || !user) return false;
  const mine = await getMyAlliances();
  if (!mine.some((alliance) => alliance.id === parsed.data.allianceId)) return false;
  const row = { userId: user.id, allianceId: parsed.data.allianceId };
  if (parsed.data.on) {
    await db()
      .delete(notificationMutedAlliances)
      .where(
        and(
          eq(notificationMutedAlliances.userId, row.userId),
          eq(notificationMutedAlliances.allianceId, row.allianceId),
        ),
      );
  } else {
    await db().insert(notificationMutedAlliances).values(row).onConflictDoNothing();
  }
  return true;
}

/**
 * For "Turn on notifications" of the guide, which promises the war ones: whoever had switched them
 * off gets them again.
 */
export async function turnOnWarKinds(): Promise<boolean> {
  const user = await getSessionUser();
  if (!user) return false;
  await db()
    .delete(notificationOptOuts)
    .where(
      and(
        eq(notificationOptOuts.userId, user.id),
        inArray(notificationOptOuts.kind, [...warKinds]),
      ),
    );
  // The switches in Settings and the notice of the war pages show it at once.
  revalidatePath("/", "layout");
  return true;
}

/** Keeps the push address of this device, for as long as this sign-in lasts. */
export async function saveSubscription(input: SubscriptionInput): Promise<boolean> {
  const parsed = subscriptionSchema.safeParse(input);
  const user = await getSessionUser();
  const sessionId = await getSessionId();
  if (!parsed.success || !user || !sessionId || !pushPublicKey()) return false;
  const { endpoint, keys } = parsed.data;
  const values = { userId: user.id, sessionId, p256dh: keys.p256dh, auth: keys.auth };
  await db()
    .insert(pushSubscriptions)
    .values({ endpoint, ...values })
    // The same browser, now with another account or another sign-in.
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values });
  return true;
}

export async function removeSubscription(endpoint: string): Promise<void> {
  const user = await getSessionUser();
  if (!user || typeof endpoint !== "string") return;
  await db()
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, user.id)));
}

export async function testPush(endpoint: string): Promise<"sent" | "gone" | "failed"> {
  const user = await getSessionUser();
  if (!user || typeof endpoint !== "string" || !pushPublicKey()) return "failed";
  return sendTest(user.id, endpoint, await appOrigin());
}

const planSchema = z.object({
  kind: z.enum(planKinds),
  id: z.number().int().positive(),
  battlegroups: z
    .array(z.union([z.literal(1), z.literal(2), z.literal(3)]))
    .min(1)
    .max(3),
});

export interface SendResult {
  ok: boolean;
  message: string;
}

/** An officer tells the players of one or more battlegroups about their plan. */
export async function sendPlan(input: z.infer<typeof planSchema>): Promise<SendResult> {
  const parsed = planSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Reload the page and try again." };
  const access = await getAccess();
  if (!access || !mayPlan(access.role)) {
    return { ok: false, message: "Only officers can send notifications." };
  }
  const { kind, id } = parsed.data;
  const { allianceId, slug } = access;
  const [plan, overview, groups] = await Promise.all([
    findOpenPlan(allianceId, kind, id),
    getAlliance(),
    getPlanGroups(allianceId, kind, id),
  ]);
  if (!plan || !overview) {
    return { ok: false, message: "This plan is closed: there is nothing to send." };
  }
  const label = plan.war ? warLabel(plan.season, plan.war) : seasonLabel(plan.season);
  const sentBy = (await getViewer()).userId;
  const chosen = groups.filter(
    (group) =>
      parsed.data.battlegroups.some((bg) => bg === group.battlegroup) &&
      group.recipients.length > 0,
  );
  if (chosen.length === 0) return { ok: false, message: "Nobody can receive it yet." };

  let people = 0;
  const refused: number[] = [];
  for (const { battlegroup, filled, recipients, lastSent } of chosen) {
    const subject = planSubject(kind, id, battlegroup);
    if (!(await claimSend({ allianceId, subject, sentBy, recipients: recipients.length }))) {
      refused.push(battlegroup);
      continue;
    }
    const title = tagged(
      overview.alliance.tag,
      planTitle({ kind, filled, sentBefore: lastSent !== null }),
    );
    const href =
      kind === "war-plan"
        ? `/${slug}/war?war=${id}&bg=${battlegroup}`
        : `/${slug}/defense?season=${id}&bg=${battlegroup}`;
    try {
      people += await notify(
        { allianceId, kind, subject, href },
        recipients.map(({ userId, memberId, tasks }) => ({
          userId,
          memberId,
          title,
          body: planBody({ kind, label, battlegroup, tasks }),
        })),
      );
    } catch (error) {
      console.error("Plan notification not sent", error);
      await releaseSend(allianceId, subject);
      const already = people > 0 ? ` ${people} already received it.` : "";
      return { ok: false, message: `It could not be sent. Try again.${already}` };
    }
  }
  if (people === 0) {
    return { ok: false, message: "It was sent a moment ago. Wait a few minutes to send it again." };
  }
  revalidatePath("/", "layout");
  const skipped =
    refused.length > 0 ? ` BG${refused.join(", BG")} already had it a moment ago.` : "";
  return {
    ok: true,
    message: `Sent to ${people} ${people === 1 ? "player" : "players"}.${skipped}`,
  };
}
