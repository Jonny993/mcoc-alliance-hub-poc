"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { Button } from "@mcoc/ui/button";
import { championClassLabels } from "@mcoc/ui/champion-card";
import { ChampionRow } from "@mcoc/ui/champion-row";
import { ChampionSearch } from "@mcoc/ui/champion-search";
import { FormDialog } from "@mcoc/ui/form-dialog";
import { Input, NativeSelect, Textarea } from "@mcoc/ui/input";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { useActionState, useState } from "react";

import { Feedback, Field, submit } from "@/features/defense/season-forms";
import type { ChampionOption } from "@/features/roster/types";

/** What the pickers need of a champion. */
export type ChampionPick = Pick<
  ChampionOption,
  "id" | "name" | "championClass" | "portraitUrl" | "imageUrl"
>;

import { addFightVideo, type VideoActionState } from "./actions";
import type { VideoPrefill } from "./types";

const initial: VideoActionState = { ok: false, message: "" };

/** A champion chosen from a search: shows it with a way to change it, and sends its id. */
function ChampionField({
  name,
  label,
  champions,
  value,
  onChange,
}: {
  name: string;
  label: string;
  champions: readonly ChampionPick[];
  value: number | undefined;
  onChange: (id: number | undefined) => void;
}) {
  const [query, setQuery] = useState("");
  const chosen = champions.find((champion) => champion.id === value);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-small text-fg-muted">{label}</span>
      <input type="hidden" name={name} value={value ?? ""} />
      {chosen ? (
        <div className="border-line flex items-center justify-between gap-2 rounded-md border p-1">
          <ChampionRow
            champion={chosen}
            detail={championClassLabels[chosen.championClass]}
            className="flex-1"
          />
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(undefined)}>
            Change
          </Button>
        </div>
      ) : (
        <ChampionSearch
          label={`Search ${label.toLowerCase()}`}
          placeholder={`Search the ${label.toLowerCase()}`}
          listLabel={label}
          query={query}
          onQueryChange={setQuery}
          results={searchByName(champions, query, (champion) => champion.name, 30)}
          resultKey={(champion) => champion.id}
          row={(champion) => ({
            champion,
            detail: championClassLabels[champion.championClass],
          })}
          onPick={(champion) => onChange(champion.id)}
          empty={`No champion matches “${query}”.`}
        />
      )}
    </div>
  );
}

/** The dialog that adds a fight video; the defender, counter and node may be filled in already. */
export function AddVideo({
  champions,
  prefill = {},
  label = "Add video",
}: {
  champions: readonly ChampionPick[];
  prefill?: VideoPrefill;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [defenderId, setDefenderId] = useState(prefill.defenderId);
  const [counterId, setCounterId] = useState(prefill.counterId);
  const [state, action, pending] = useActionState(
    async (previous: VideoActionState, data: FormData) => {
      const result = await addFightVideo(previous, data);
      if (result.ok) setOpen(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, open, initial);
  return (
    <>
      <ActionButton
        action="add"
        label={label}
        variant="primary"
        onClick={() => {
          setDefenderId(prefill.defenderId);
          setCounterId(prefill.counterId);
          setOpen(true);
        }}
      />
      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add a fight video"
        description="Paste a public YouTube link, then say which defender it was filmed against and which counter won. It is added to the season in progress."
        submitLabel="Add video"
        pending={pending}
        feedback={!shown.ok && <Feedback state={shown} />}
        onSubmit={(event) => submit(event, action)}
      >
        {prefill.warId !== undefined && <input type="hidden" name="warId" value={prefill.warId} />}
        <Field label="YouTube link">
          <Input
            name="link"
            type="url"
            inputMode="url"
            maxLength={300}
            required
            placeholder="https://youtu.be/…"
          />
        </Field>
        <ChampionField
          name="defenderId"
          label="Defender"
          champions={champions}
          value={defenderId}
          onChange={setDefenderId}
        />
        <ChampionField
          name="counterId"
          label="Counter"
          champions={champions}
          value={counterId}
          onChange={setCounterId}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Node">
            <Input
              name="node"
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              required
              defaultValue={prefill.node}
            />
          </Field>
          <Field label="Tier (optional)">
            <NativeSelect name="tier" defaultValue="">
              <option value="">Not said</option>
              <option value="1">Tier 1</option>
              <option value="2">Tier 2</option>
              <option value="3">Tier 3</option>
            </NativeSelect>
          </Field>
        </div>
        <Field label="How it went (optional)">
          <Textarea
            name="description"
            rows={3}
            maxLength={400}
            placeholder="A few words: what to dodge, when to special…"
          />
        </Field>
      </FormDialog>
    </>
  );
}
