import "server-only";

import { notifications, pushSubscriptions, sessions } from "@mcoc/db/schema";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { sendNotification, setVapidDetails, WebPushError } from "web-push";

import { db } from "@/lib/db";
import { serverEnv } from "@/lib/env";

import type { Message } from "./messages";

/** Who push services can contact about this app. Apple refuses anything but https and mailto. */
const FALLBACK_SUBJECT = "https://github.com/Jonny993/mcoc-alliance-hub-poc";

let publicKey: string | null | undefined;

/** The public VAPID key, or null while push is not set up: the in-app list works without it. */
export function pushPublicKey(): string | null {
  if (publicKey !== undefined) return publicKey;
  const env = serverEnv();
  publicKey = null;
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
    const address = env.BETTER_AUTH_URL;
    const subject = address?.startsWith("https://") ? address : FALLBACK_SUBJECT;
    try {
      setVapidDetails(subject, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
      publicKey = env.VAPID_PUBLIC_KEY;
    } catch {
      // A mistyped key must not take the app down. The error could quote it: not logged.
      console.error("Push notifications are off: the VAPID keys are not valid.");
    }
  }
  return publicKey;
}

export interface Push extends Message {
  userId: string;
  /** Path in the app that a tap opens. */
  path: string;
  /** A later push with the same tag replaces the one still on screen. */
  tag: string;
  /** How long its push service keeps trying a device that is off; a day by default. */
  ttlSeconds?: number;
}

/**
 * The declarative format (w3.org/TR/push-api): iOS 18.4 shows it by itself, everybody else goes
 * through `public/sw.js`, which reads the same fields.
 */
export function pushPayload(push: Push, origin: string, unread: number): string {
  return JSON.stringify({
    web_push: 8030,
    notification: {
      title: push.title,
      body: push.body,
      navigate: `${origin}${push.path}`,
      tag: push.tag,
      data: { unread },
    },
  });
}

const TTL_SECONDS = 24 * 60 * 60;
const TIMEOUT_MS = 8000;

type Device = Pick<typeof pushSubscriptions.$inferSelect, "id" | "endpoint" | "p256dh" | "auth">;

/** Sends to one device. "gone" when its push service no longer knows it. */
async function deliver(
  device: Device,
  payload: string,
  ttl = TTL_SECONDS,
): Promise<"sent" | "gone" | "failed"> {
  try {
    const { endpoint, p256dh, auth } = device;
    await sendNotification({ endpoint, keys: { p256dh, auth } }, payload, {
      TTL: ttl,
      urgency: "high",
      timeout: TIMEOUT_MS,
    });
    return "sent";
  } catch (error) {
    if (error instanceof WebPushError && [404, 410].includes(error.statusCode)) return "gone";
    // The address of a device is a secret: only the service and the answer are logged.
    const status = error instanceof WebPushError ? error.statusCode : "no answer";
    console.error(`Push not delivered by ${new URL(device.endpoint).hostname}: ${status}`);
    return "failed";
  }
}

async function forget(ids: number[]) {
  if (ids.length > 0)
    await db().delete(pushSubscriptions).where(inArray(pushSubscriptions.id, ids));
}

/** Sends to every device of the people named. Never throws: the in-app list already has it. */
export async function sendPushes(pushes: readonly Push[], origin: string): Promise<void> {
  if (pushes.length === 0 || !pushPublicKey()) return;
  try {
    const devices = await db()
      .select({
        id: pushSubscriptions.id,
        userId: pushSubscriptions.userId,
        endpoint: pushSubscriptions.endpoint,
        p256dh: pushSubscriptions.p256dh,
        auth: pushSubscriptions.auth,
        // The outer column by name: Drizzle drops the table from it, and it would match itself.
        unread: sql<number>`(select count(*)::int from ${notifications} n
          where n.user_id = push_subscriptions.user_id and n.read_at is null)`,
      })
      .from(pushSubscriptions)
      // A sign-in that expired keeps its row until somebody uses it again.
      .innerJoin(sessions, eq(sessions.id, pushSubscriptions.sessionId))
      .where(
        and(
          inArray(pushSubscriptions.userId, [...new Set(pushes.map((push) => push.userId))]),
          gt(sessions.expiresAt, sql`now()`),
        ),
      );
    const jobs = devices.flatMap((device) =>
      pushes
        .filter((push) => push.userId === device.userId)
        .map(async (push) => ({
          id: device.id,
          result: await deliver(device, pushPayload(push, origin, device.unread), push.ttlSeconds),
        })),
    );
    const results = await Promise.all(jobs);
    await forget(results.filter(({ result }) => result === "gone").map(({ id }) => id));
  } catch (error) {
    console.error("Pushes not sent", error);
  }
}

/** Sends a test to one device of an account. */
export async function sendTest(
  userId: string,
  endpoint: string,
  origin: string,
): Promise<"sent" | "gone" | "failed"> {
  const [device] = await db()
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint))
    .limit(1);
  if (!device || device.userId !== userId) return "gone";
  const push: Push = {
    userId,
    title: "It works",
    body: "Notifications reach this device.",
    // Back to the card it was sent from: a test is not listed among the notifications.
    path: "/settings#notifications",
    tag: "test",
  };
  const result = await deliver(device, pushPayload(push, origin, 0));
  if (result === "gone") await forget([device.id]);
  return result;
}
