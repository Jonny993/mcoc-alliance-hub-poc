"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { Button } from "@mcoc/ui/button";
import { championClassLabels, type ChampionClass } from "@mcoc/ui/champion-card";
import { ClassIcon } from "@mcoc/ui/class-icon";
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

import { addFightVideo, editFightVideo, type VideoActionState } from "./actions";
import type { VideoView, VideoPrefill } from "./types";

const initial: VideoActionState = { ok: false, message: "" };

/** A champion chosen from a search: shows it with a way to change it, and sends its id. */
/** The class icon and name, as the roster shows a class. */
function classDetail(championClass: ChampionClass) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <ClassIcon championClass={championClass} size={12} className="rounded-[3px]" />
      {championClassLabels[championClass]}
    </span>
  );
}

function ChampionField({
  name,
  label,
  champions,
  value,
  onChange,
  locked = false,
}: {
  name: string;
  label: string;
  champions: readonly ChampionPick[];
  value: number | undefined;
  onChange: (id: number | undefined) => void;
  /** The champion is fixed by where the dialog was opened: no way to change it. */
  locked?: boolean;
}) {
  const [query, setQuery] = useState("");
  // After "Change" the search opens with the keyboard; on first open it stays quiet.
  const [searching, setSearching] = useState(false);
  const chosen = champions.find((champion) => champion.id === value);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-small text-fg-muted">{label}</span>
      <input type="hidden" name={name} value={value ?? ""} />
      {chosen ? (
        <div className="border-line flex items-center justify-between gap-2 rounded-md border p-1">
          <ChampionRow
            champion={chosen}
            detail={classDetail(chosen.championClass)}
            className="min-w-0 flex-1"
          />
          {!locked && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setQuery("");
                setSearching(true);
                onChange(undefined);
              }}
            >
              Change
            </Button>
          )}
        </div>
      ) : (
        <ChampionSearch
          autoFocus={searching}
          label={`Search ${label.toLowerCase()}`}
          placeholder={`Search the ${label.toLowerCase()}`}
          listLabel={label}
          query={query}
          onQueryChange={setQuery}
          results={searchByName(champions, query, (champion) => champion.name, 30)}
          resultKey={(champion) => champion.id}
          row={(champion) => ({
            champion,
            detail: classDetail(champion.championClass),
          })}
          onPick={(champion) => onChange(champion.id)}
          empty={`No champion matches “${query}”.`}
        />
      )}
    </div>
  );
}

interface VideoDefaults {
  defenderId?: number | undefined;
  counterId?: number | undefined;
  season?: number | undefined;
  node?: number | undefined;
  tier?: number | null | undefined;
  description?: string | undefined;
}

/** Everything about a video but its link; shared by the add and the edit dialogs. */
function VideoFields({
  champions,
  defaults,
  lock = [],
}: {
  champions: readonly ChampionPick[];
  defaults: VideoDefaults;
  lock?: readonly ("defender" | "node")[] | undefined;
}) {
  const [defenderId, setDefenderId] = useState(defaults.defenderId);
  const [counterId, setCounterId] = useState(defaults.counterId);
  return (
    <>
      <ChampionField
        name="defenderId"
        label="Defender"
        champions={champions}
        value={defenderId}
        onChange={setDefenderId}
        locked={lock.includes("defender") && defenderId !== undefined}
      />
      <ChampionField
        name="counterId"
        label="Counter"
        champions={champions}
        value={counterId}
        onChange={setCounterId}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Season (optional)">
          <Input
            name="season"
            type="number"
            inputMode="numeric"
            min={1}
            max={999}
            defaultValue={defaults.season}
          />
        </Field>
        <Field label="Node">
          <Input
            name="node"
            type="number"
            inputMode="numeric"
            min={1}
            max={50}
            required
            className="read-only:opacity-60"
            readOnly={lock.includes("node") && defaults.node !== undefined}
            defaultValue={defaults.node}
          />
        </Field>
      </div>
      <Field label="Tier (optional)">
        <NativeSelect name="tier" defaultValue={defaults.tier ? String(defaults.tier) : ""}>
          <option value="">Not said</option>
          <option value="1">Tier 1</option>
          <option value="2">Tier 2</option>
          <option value="3">Tier 3</option>
        </NativeSelect>
      </Field>
      <Field label="Notes (optional)">
        <Textarea
          name="description"
          rows={3}
          maxLength={400}
          defaultValue={defaults.description}
          placeholder="A few words: what to dodge, when to special…"
        />
      </Field>
    </>
  );
}

/** The dialog that edits a fight video; the link and the war stay as they were. */
export function EditVideo({
  video,
  champions,
  onClose,
}: {
  video: VideoView | null;
  champions: readonly ChampionPick[];
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (previous: VideoActionState, data: FormData) => {
      const result = await editFightVideo(previous, data);
      if (result.ok) onClose();
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, video !== null, initial);
  return (
    <FormDialog
      open={video !== null}
      onClose={onClose}
      title="Edit fight video"
      description="Change the champions, node or notes. The link stays as it was."
      submitLabel="Save"
      pending={pending}
      feedback={!shown.ok && <Feedback state={shown} />}
      onSubmit={(event) => submit(event, action)}
    >
      {video && (
        <>
          <input type="hidden" name="videoId" value={video.id} />
          <VideoFields
            key={video.id}
            champions={champions}
            defaults={{
              defenderId: video.defender.id,
              counterId: video.counter.id,
              season: video.seasonNumber ?? undefined,
              node: video.node,
              tier: video.tier,
              description: video.description,
            }}
          />
        </>
      )}
    </FormDialog>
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
        data-tour="videos-add"
        onClick={() => {
          setOpen(true);
        }}
      />
      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add a fight video"
        description="Paste a public YouTube link, then say which defender it was filmed against and which counter won. The season, the tier and the notes are optional."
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
        <VideoFields
          champions={champions}
          lock={prefill.lock}
          defaults={{
            defenderId: prefill.defenderId,
            counterId: prefill.counterId,
            node: prefill.node,
          }}
        />
      </FormDialog>
    </>
  );
}
