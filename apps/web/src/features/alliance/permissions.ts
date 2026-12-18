import "server-only";

import { alliances } from "@mcoc/db/schema";
import { asc } from "drizzle-orm";

import { getSessionUser } from "@/features/auth/session";
import { localOpenMode } from "@/lib/auth";
import { db } from "@/lib/db";
import { serverEnv } from "@/lib/env";

export interface AdminAccess {
  /** Signed in as the account that owns the alliance, or running locally with no sign-in set up. */
  canManage: boolean;
  /** Signed in (or running locally with no sign-in set up). */
  canCreate: boolean;
  signedIn: boolean;
}

/**
 * Who can change the alliance: only its admin, the account in `alliances.ownerUserId`. Outside
 * Vercel, with no sign-in configured, everything is open so local development keeps working.
 * The app has one alliance for now: the first one created.
 */
export async function getAdminAccess(): Promise<AdminAccess> {
  if (localOpenMode()) return { canManage: true, canCreate: true, signedIn: true };
  const user = await getSessionUser();
  if (!user) return { canManage: false, canCreate: false, signedIn: false };
  const [alliance] = await db()
    .select({ ownerUserId: alliances.ownerUserId })
    .from(alliances)
    .orderBy(asc(alliances.id))
    .limit(1);
  const env = serverEnv();
  const creationOpen = env.VERCEL_ENV !== "production" || env.ALLIANCE_CREATION_ENABLED;
  return {
    canManage: alliance?.ownerUserId === user.id,
    canCreate: creationOpen,
    signedIn: true,
  };
}

export async function canManageAlliance(): Promise<boolean> {
  return (await getAdminAccess()).canManage;
}
