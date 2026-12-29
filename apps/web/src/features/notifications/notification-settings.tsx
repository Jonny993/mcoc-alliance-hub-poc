import { Card } from "@mcoc/ui/card";
import { headers } from "next/headers";

import { getAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { prefersAmPm } from "@/lib/clock";

import { AllianceSwitches } from "./alliance-switches";
import { getPushConfig } from "./config";
import { KindSwitches } from "./kind-switches";
import { kindsFor } from "./kinds";
import { PushDevice } from "./push-device";
import { PushGuideOnce } from "./push-guide";
import { getAlertAlliances, getOptOuts, getReminderHours } from "./queries";

async function load() {
  try {
    const config = await getPushConfig();
    if (!config) return null;
    const viewer = await getViewer();
    const access = await getAccess();
    const kinds = kindsFor({
      planner:
        viewer.hubAdmin ||
        mayPlan(access?.role) ||
        viewer.memberships.some((row) => row.role === "officer"),
      player: viewer.memberships.length > 0,
    });
    const [off, hours, alliances] = await Promise.all([
      getOptOuts(config.userId),
      getReminderHours(config.userId),
      getAlertAlliances(config.userId),
    ]);
    return { config, kinds, off, hours, alliances };
  } catch (error) {
    console.error("Notification settings unavailable", error);
    return null;
  }
}

/** The notifications of the signed-in person: this device, and what to receive. */
export async function NotificationSettings({ guide = false }: { guide?: boolean }) {
  const data = await load();
  if (!data) return null;
  const { config, kinds, off, hours, alliances } = data;
  const amPm = prefersAmPm((await headers()).get("accept-language"));
  return (
    <Card title="Notifications" id="notifications" className="scroll-mt-4">
      <PushDevice config={config} />
      <PushGuideOnce config={config} asked={guide} />
      {kinds.length > 0 && (
        <div className="border-line border-t pt-3">
          <h3 className="text-body-strong text-fg">What to receive</h3>
          <p className="text-small text-fg-muted">
            On all your devices. What is off is not in the list either.
          </p>
          {/* Keyed: the guide can switch kinds back on, and the switches then start over. */}
          <KindSwitches key={off.join()} kinds={kinds} off={off} hours={hours} amPm={amPm} />
        </div>
      )}
      {/* With one alliance, the switches above already say it all. */}
      {alliances.length > 1 && (
        <div className="border-line border-t pt-3">
          <h3 className="text-body-strong text-fg">Alliances</h3>
          <p className="text-small text-fg-muted">
            Turn off the ones you do not want to hear from.
          </p>
          <AllianceSwitches alliances={alliances} />
        </div>
      )}
    </Card>
  );
}
