"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { FormDialog } from "@mcoc/ui/form-dialog";
import { Input, NativeSelect } from "@mcoc/ui/input";
import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { useActionState, useState } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import { Feedback, Field, initial, submit } from "@/features/defense/season-forms";

import { savePeriod } from "./actions";

export interface PeriodValues {
  number: number;
  kind: "season" | "off_season";
  startsOn: string;
  endsOn: string | null;
  attackersPerMember: number;
}

/** Edits the dates of a period of the calendar, or adds one. */
export function PeriodDialog({ period, add }: { period: PeriodValues; add?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await savePeriod(previous, data);
      if (result.ok) setOpen(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, open, initial);
  return (
    <>
      <ActionButton
        action={add ? "add" : "edit"}
        label={add ? "Add period" : "Edit"}
        size="sm"
        onClick={() => setOpen(true)}
      />
      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={add ? "Add a period" : "Edit the dates"}
        description="Every alliance follows these dates. A date typed here is never overwritten by the announcements."
        pending={pending}
        feedback={!shown.ok && <Feedback state={shown} />}
        onSubmit={(event) => submit(event, action)}
      >
        {add ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <NativeSelect name="kind" defaultValue={period.kind}>
                <option value="season">Season</option>
                <option value="off_season">Off season after</option>
              </NativeSelect>
            </Field>
            <Field label="Number">
              <Input type="number" name="number" min={1} defaultValue={period.number} />
            </Field>
          </div>
        ) : (
          <>
            <input type="hidden" name="kind" value={period.kind} />
            <input type="hidden" name="number" value={period.number} />
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts on">
            <Input type="date" name="startsOn" defaultValue={period.startsOn} />
          </Field>
          <Field label="Next one starts on">
            <Input type="date" name="endsOn" defaultValue={period.endsOn ?? ""} />
          </Field>
          <Field label="Champions an attacker brings">
            <Input
              type="number"
              name="attackersPerMember"
              min={1}
              max={5}
              defaultValue={period.attackersPerMember}
            />
          </Field>
        </div>
      </FormDialog>
    </>
  );
}
