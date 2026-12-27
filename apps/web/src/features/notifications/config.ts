import "server-only";

import { createHash } from "node:crypto";

import { getSessionId, getSessionUser } from "@/features/auth/session";

import { pushPublicKey } from "./push";
import type { PushConfig } from "./push-client";

/** What the pages need to turn push on; null without a signed-in account. */
export async function getPushConfig(): Promise<PushConfig | null> {
  const user = await getSessionUser();
  const sessionId = await getSessionId();
  if (!user || !sessionId) return null;
  return {
    publicKey: pushPublicKey(),
    userId: user.id,
    // Only to notice a new sign-in: the id itself stays on the server.
    sessionKey: createHash("sha256").update(sessionId).digest("hex").slice(0, 16),
  };
}
