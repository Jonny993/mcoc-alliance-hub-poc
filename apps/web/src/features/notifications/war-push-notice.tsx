import { getAccess } from "@/features/auth/access";

import { getPushConfig } from "./config";
import { planKinds } from "./kinds";
import { PushNotice } from "./push-notice";
import { getMutedAlliances, getOptOuts } from "./queries";

async function load() {
  try {
    const config = await getPushConfig();
    if (!config?.publicKey) return null;
    const [off, muted, access] = await Promise.all([
      getOptOuts(config.userId),
      getMutedAlliances(config.userId),
      getAccess(),
    ]);
    // Switched off on purpose: nothing to insist about.
    if (access && muted.includes(access.allianceId)) return null;
    return { config, planOff: planKinds.some((kind) => off.includes(kind)) };
  } catch (error) {
    console.error("Notification notice unavailable", error);
    return null;
  }
}

/** The notice of the war pages, for the signed-in person. */
export async function WarPushNotice() {
  const data = await load();
  return data && <PushNotice {...data} />;
}
