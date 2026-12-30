import "server-only";

import { activityLog, alliances, users } from "@mcoc/db/schema";
import { and, desc, eq, gt, lt, or, isNull, sql } from "drizzle-orm";
import { headers } from "next/headers";

import { getAccess } from "@/features/auth/access";
import { getSessionUser } from "@/features/auth/session";
import { db } from "@/lib/db";

import { deviceOf, type Device } from "./device";
import { keepDays, loggedPage, presenceMinutes, visitWindowMinutes } from "./paths";

/** Writes that the person is around, at most every few minutes. No other request is made. */
async function touchPresence(userId: string, device: Device): Promise<void> {
  await db()
    .update(users)
    .set({ lastSeenAt: sql`now()`, lastDevice: device })
    .where(
      and(
        eq(users.id, userId),
        or(
          isNull(users.lastSeenAt),
          sql`${users.lastDevice} is distinct from ${device}`,
          lt(users.lastSeenAt, sql`now() - make_interval(mins => ${presenceMinutes})`),
        ),
      ),
    );
}

/** Logs that the signed-in person opened a page. Never throws: the log must not break the app. */
export async function recordVisit(pathname: string): Promise<void> {
  try {
    const user = await getSessionUser();
    const page = loggedPage(pathname);
    if (!user || !page) return;
    const device = deviceOf((await headers()).get("user-agent"));
    await touchPresence(user.id, device);
    let allianceId: number | null = null;
    if (page.slug) {
      const [row] = await db()
        .select({ id: alliances.id })
        .from(alliances)
        .where(eq(alliances.slug, page.slug))
        .limit(1);
      if (!row) return;
      allianceId = row.id;
    }
    const [recent] = await db()
      .select({ id: activityLog.id })
      .from(activityLog)
      .where(
        and(
          eq(activityLog.userId, user.id),
          eq(activityLog.kind, "visit"),
          eq(activityLog.section, page.section),
          allianceId === null
            ? isNull(activityLog.allianceId)
            : eq(activityLog.allianceId, allianceId),
          gt(activityLog.lastAt, sql`now() - make_interval(mins => ${visitWindowMinutes})`),
        ),
      )
      .orderBy(desc(activityLog.lastAt))
      .limit(1);
    if (recent) {
      await db()
        .update(activityLog)
        .set({ lastAt: sql`now()`, device })
        .where(eq(activityLog.id, recent.id));
      return;
    }
    const access = await getAccess().catch(() => null);
    await db()
      .insert(activityLog)
      .values({
        userId: user.id,
        allianceId,
        memberId: access && access.allianceId === allianceId ? access.memberId : null,
        kind: "visit",
        section: page.section,
        device,
      });
    // The log keeps itself tidy without a scheduled job: about one new visit in a hundred cleans up.
    if (Math.random() < 0.01) await pruneActivity();
  } catch (error) {
    console.error("Activity log: visit not saved", error);
  }
}

/**
 * Logs a change made by the signed-in person in the alliance of the address. Call it after the
 * change worked. Never throws: the log must not break the app.
 */
export async function recordChange(
  section: string,
  summary: string,
  allianceId?: number,
): Promise<void> {
  try {
    const user = await getSessionUser();
    if (!user) return;
    const access = await getAccess().catch(() => null);
    const device = deviceOf((await headers()).get("user-agent"));
    await touchPresence(user.id, device);
    await db()
      .insert(activityLog)
      .values({
        userId: user.id,
        allianceId: allianceId ?? access?.allianceId ?? null,
        memberId:
          access && (allianceId ?? access.allianceId) === access.allianceId
            ? access.memberId
            : null,
        kind: "change",
        device,
        section,
        summary: summary.slice(0, 200),
      });
  } catch (error) {
    console.error("Activity log: change not saved", error);
  }
}

/** Deletes what is older than the retention. Returns how many rows went. */
export async function pruneActivity(): Promise<number> {
  const rows = await db()
    .delete(activityLog)
    .where(lt(activityLog.lastAt, sql`now() - make_interval(days => ${keepDays})`))
    .returning({ id: activityLog.id });
  return rows.length;
}
