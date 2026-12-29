"use client";

import { MAX_ASCENSION } from "@mcoc/db/schema";
import { Button } from "@mcoc/ui/button";
import { Card } from "@mcoc/ui/card";
import { NativeSelect } from "@mcoc/ui/input";
import { Save } from "lucide-react";
import { startTransition, useActionState, useState, type FormEvent } from "react";

import { Field } from "@/features/alliance/member-fields";
import { ascensionLabel } from "@/features/roster/schema";

import { saveAscensionLimits, type GameSettingsState } from "./actions";
import type { AscensionLimits } from "./limits";

const levels = Array.from({ length: MAX_ASCENSION + 1 }, (_, i) => i);

const fields = [
  { name: "sevenStar", label: "7★ champions" },
  { name: "fourToSix", label: "4★ to 6★ champions" },
] as const;

export function AscensionLimitsForm({ limits }: { limits: AscensionLimits }) {
  const [values, setValues] = useState(limits);
  const [state, action, pending] = useActionState(saveAscensionLimits, {
    ok: false,
  } as GameSettingsState);

  // Not `<form action>`: React would reset the selects after saving.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <Card title="Highest ascension" data-tour="ascension-limits">
      <p className="text-small text-fg-muted">
        Applies to every alliance. Raise it when the game adds a level. Champions already in a
        roster are not changed.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(({ name, label }) => (
            <Field key={name} label={label}>
              <NativeSelect
                name={name}
                value={values[name]}
                onChange={(event) =>
                  setValues((now) => ({ ...now, [name]: Number(event.target.value) }))
                }
              >
                {levels.map((value) => (
                  <option key={value} value={value}>
                    {ascensionLabel(value)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          ))}
        </div>
        {state.message && (
          <p
            role={state.ok ? "status" : "alert"}
            className={state.ok ? "text-small text-fg-muted" : "text-small text-danger"}
          >
            {state.message}
          </p>
        )}
        <Button type="submit" variant="primary" loading={pending} className="self-start">
          <Save aria-hidden /> Save
        </Button>
      </form>
    </Card>
  );
}
