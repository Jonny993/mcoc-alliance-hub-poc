"use client";

import { Card } from "@mcoc/ui/card";
import { SwitchRow } from "@mcoc/ui/switch";
import { useOptimistic, useState, useTransition } from "react";

import { saveParticipation } from "./actions";

/** Which wars open by themselves for the alliance: the one thing each alliance decides. */
export function Participation({
  playsSeason,
  playsOffSeason,
  canEdit,
}: {
  playsSeason: boolean;
  playsOffSeason: boolean;
  canEdit: boolean;
}) {
  const [value, setValue] = useOptimistic({ playsSeason, playsOffSeason });
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const change = (next: typeof value) =>
    startTransition(async () => {
      setValue(next);
      const result = await saveParticipation(next);
      setError(result.ok ? undefined : result.message);
    });
  return (
    <Card title="Wars we play" data-tour="participation">
      <p className="text-small text-fg-muted">Changes apply from the next war.</p>
      <SwitchRow
        title="Season wars"
        description="Each war opens by itself when matchmaking starts."
        checked={value.playsSeason}
        disabled={!canEdit || pending}
        onCheckedChange={(checked) => change({ ...value, playsSeason: checked })}
      />
      <SwitchRow
        title="Off season wars"
        description="The same between two seasons."
        checked={value.playsOffSeason}
        disabled={!canEdit || pending}
        onCheckedChange={(checked) => change({ ...value, playsOffSeason: checked })}
      />
      {error && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}
    </Card>
  );
}
