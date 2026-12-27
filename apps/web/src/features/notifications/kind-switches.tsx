"use client";

import { SwitchRow } from "@mcoc/ui/switch";
import { useState } from "react";

import { setKind } from "./actions";
import { kindTexts, type OptionalKind } from "./kinds";

/** What to receive. Each switch is saved at once, for every device of the account. */
export function KindSwitches({ kinds, off }: { kinds: OptionalKind[]; off: string[] }) {
  const [refused, setRefused] = useState(off);
  const [saving, setSaving] = useState<OptionalKind>();
  const [failed, setFailed] = useState(false);

  const change = async (kind: OptionalKind, on: boolean) => {
    const before = refused;
    setFailed(false);
    setSaving(kind);
    setRefused(on ? before.filter((entry) => entry !== kind) : [...before, kind]);
    const saved = await setKind(kind, on).catch(() => false);
    if (!saved) {
      setRefused(before);
      setFailed(true);
    }
    setSaving(undefined);
  };

  return (
    <div>
      <div className="divide-line divide-y">
        {kinds.map((kind) => (
          <SwitchRow
            key={kind}
            {...kindTexts[kind]}
            checked={!refused.includes(kind)}
            disabled={saving !== undefined && saving !== kind}
            onCheckedChange={(on) => void change(kind, on)}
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
