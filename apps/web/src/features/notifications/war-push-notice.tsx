import { getPushConfig } from "./config";
import { planKinds } from "./kinds";
import { PushNotice } from "./push-notice";
import { getOptOuts } from "./queries";

async function load() {
  try {
    const config = await getPushConfig();
    if (!config?.publicKey) return null;
    const off = await getOptOuts(config.userId);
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
