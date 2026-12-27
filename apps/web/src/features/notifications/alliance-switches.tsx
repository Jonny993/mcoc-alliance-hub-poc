"use client";

import { SwitchRow } from "@mcoc/ui/switch";
import { useState } from "react";

import { setAllianceAlerts } from "./actions";
import type { AlertAlliance } from "./queries";

/** Which alliances notify this account. Each switch is saved at once, for every device. */
export function AllianceSwitches({ alliances }: { alliances: AlertAlliance[] }) {
  const [muted, setMuted] = useState(() => alliances.filter((a) => !a.on).map((a) => a.id));
  const [saving, setSaving] = useState<number>();
  const [failed, setFailed] = useState(false);

  const change = async (id: number, on: boolean) => {
    const before = muted;
    setFailed(false);
    setSaving(id);
    setMuted(on ? before.filter((entry) => entry !== id) : [...before, id]);
    if (!(await setAllianceAlerts(id, on).catch(() => false))) {
      setMuted(before);
      setFailed(true);
    }
    setSaving(undefined);
  };

  return (
    <div>
      <div className="divide-line divide-y">
        {alliances.map(({ id, title, description }) => (
          <SwitchRow
            key={id}
            title={title}
            description={description}
            checked={!muted.includes(id)}
            disabled={saving !== undefined && saving !== id}
            onCheckedChange={(on) => void change(id, on)}
          />
        ))}
      </div>
      {failed && (
        <p role="alert" className="text-small text-danger">
          The choice was not saved. Try again.
        </p>
      )}
    </div>
  );
}
