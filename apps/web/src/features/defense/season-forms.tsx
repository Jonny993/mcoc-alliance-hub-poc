"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";

import { FormDialog } from "@mcoc/ui/form-dialog";
import { Globe, Pencil, Plus, Trash2 } from "lucide-react";
import { startTransition, useActionState, useId, useState } from "react";

import { useResultKeys } from "@mcoc/ui/lib/use-result-keys";

import {
  removeGlobal,
  saveGlobal,
  deleteSeason,
  startSeason,
  updateSeason,
  type DefenseActionState,
} from "./actions";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { Input, NativeSelect, SearchField } from "@mcoc/ui/input";

import { resolveNameList, splitNameList } from "./name-list";
import { nextSeasonSuggestions } from "./rules";
import { seasonLabel, type GlobalView, type SeasonView } from "./types";

export const initial: DefenseActionState = { ok: false };

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
      {label}
      {children}
    </label>
  );
}

export function Feedback({ state }: { state: DefenseActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={state.ok ? "text-small" : "text-small text-danger"}
    >
      {state.message}
    </p>
  );
}

/** Submits without letting React reset the form, so a refused save keeps what was typed. */
export function submit(event: React.FormEvent<HTMLFormElement>, action: (data: FormData) => void) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  startTransition(() => action(data));
}

/** What a save would change, in words, for the confirmation. */
function changes(season: SeasonView, data: FormData): string[] {
  const read = (name: string) => String(data.get(name) ?? "");
  const list: string[] = [];
  const kind = read("kind") as SeasonView["kind"];
  const number = Number(read("number"));
  if (kind !== season.kind || number !== season.number) {
    list.push(`Name: ${seasonLabel(season)} → ${seasonLabel({ kind, number })}`);
  }
  if (Number(read("plannedWars")) !== season.plannedWars) {
    list.push(`Planned wars: ${season.plannedWars} → ${read("plannedWars")}`);
  }
  if (Number(read("attackersPerMember")) !== season.attackersPerMember) {
    list.push(
      `Champions an attacker brings: ${season.attackersPerMember} → ${read("attackersPerMember")}`,
    );
  }
  if (read("startsOn") !== (season.startsOn ?? "")) {
    list.push(`Starts on: ${season.startsOn ?? "not set"} → ${read("startsOn") || "not set"}`);
  }
  if (read("endsOn") !== (season.endsOn ?? "")) {
    list.push(`Ends on: ${season.endsOn ?? "not set"} → ${read("endsOn") || "not set"}`);
  }
  return list;
}

/**
 * Number, kind, dates and planned wars of a season, plus deleting it. Saving and deleting both
 * ask for confirmation first.
 */
export function SeasonSettings({ season, canEdit }: { season: SeasonView; canEdit: boolean }) {
  const [staged, setStaged] = useState<FormData | undefined>();
  const [deleting, setDeleting] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await updateSeason(previous, data);
      if (result.ok) setStaged(undefined);
      return result;
    },
    initial,
  );
  const [deleteState, remove, deletePending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await deleteSeason(previous, data);
      if (result.ok) setDeleting(false);
      return result;
    },
    initial,
  );
  const diff = staged ? changes(season, staged) : [];

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setStaged(new FormData(event.currentTarget));
        }}
        className="flex flex-col gap-3"
      >
        <input type="hidden" name="seasonId" value={season.id} />
        <fieldset disabled={!canEdit} className="grid gap-3 md:grid-cols-3">
          <Field label="Type">
            <NativeSelect name="kind" defaultValue={season.kind}>
              <option value="season">Season</option>
              <option value="off_season">Off season</option>
            </NativeSelect>
          </Field>
          <Field label="Number">
            <Input type="number" name="number" min={1} defaultValue={season.number} />
          </Field>
          <Field label="Planned wars">
            <Input
              type="number"
              name="plannedWars"
              min={1}
              max={60}
              defaultValue={season.plannedWars}
            />
          </Field>
          <Field label="Champions an attacker brings">
            <Input
              type="number"
              name="attackersPerMember"
              min={1}
              max={5}
              defaultValue={season.attackersPerMember}
            />
          </Field>
          <Field label="Starts on">
            <Input type="date" name="startsOn" defaultValue={season.startsOn ?? ""} />
          </Field>
          <Field label="Ends on">
            <Input type="date" name="endsOn" defaultValue={season.endsOn ?? ""} />
          </Field>
        </fieldset>
        <Feedback state={state} />
        <Feedback state={deleteState} />
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" size="sm" loading={pending}>
              Save season
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              className="ml-auto"
              onClick={() => setDeleting(true)}
            >
              <Trash2 aria-hidden /> Delete season
            </Button>
          </div>
        )}
      </form>

      <Dialog open={staged !== undefined} onOpenChange={(open) => !open && setStaged(undefined)}>
        <DialogContent className="md:w-[min(92vw,460px)]">
          <>
            <DialogHeader>
              <DialogTitle>Save the changes to {seasonLabel(season)}?</DialogTitle>
              <DialogDescription>
                {diff.length === 0 ? "Nothing has changed." : "These changes will be saved:"}
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <ul className="text-small flex flex-col gap-1">
                {diff.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </DialogBody>
            <DialogFooter message={<Feedback state={state} />}>
              <Button
                variant="primary"
                loading={pending}
                disabled={diff.length === 0}
                onClick={() => staged && startTransition(() => action(staged))}
              >
                Save
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent className="md:w-[min(92vw,460px)]">
          <DialogForm action={remove}>
            <DialogHeader>
              <DialogTitle className="text-danger">Delete {seasonLabel(season)}?</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <input type="hidden" name="seasonId" value={season.id} />
              <DialogDescription>
                Its defense and its globals are deleted with it. This cannot be undone.
                {!season.closed &&
                  " It is the open season: the previous one becomes the open season again."}
              </DialogDescription>
            </DialogBody>
            <DialogFooter message={!deleteState.ok && <Feedback state={deleteState} />}>
              <Button type="submit" variant="danger" loading={deletePending}>
                <Trash2 aria-hidden /> Delete
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </DialogForm>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Starts the next season or off season: closes the open one and copies its defense and globals. */
export function StartSeason({
  latest,
  open,
  canEdit,
}: {
  latest: SeasonView | undefined;
  open: SeasonView | undefined;
  canEdit: boolean;
}) {
  const suggestions = nextSeasonSuggestions(latest);
  const [openDialog, setOpenDialog] = useState(false);
  const [choice, setChoice] = useState(0);
  const [state, action, pending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await startSeason(previous, data);
      if (result.ok) setOpenDialog(false);
      return result;
    },
    initial,
  );
  if (!canEdit) return null;
  const suggestion = suggestions[choice] ?? suggestions[0]!;
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpenDialog(true)}>
        <Plus aria-hidden /> Start a season
      </Button>
      <FormDialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        title="Start a season"
        description={
          open
            ? `${seasonLabel(open)} will be closed. The new one starts with its defense and globals, which you can change.`
            : "The first season of the alliance: choose a season or an off season and set its number (for example the off season after 72)."
        }
        submitLabel="Start"
        pending={pending}
        feedback={<Feedback state={state} />}
        onSubmit={(event) => submit(event, action)}
      >
        {suggestions.length > 1 && (
          <Field label="Next">
            <NativeSelect
              value={choice}
              onChange={(event) => setChoice(Number(event.target.value))}
            >
              {suggestions.map((s, index) => (
                <option key={`${s.kind}-${s.number}`} value={index}>
                  {seasonLabel(s)}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
        <input type="hidden" name="kind" value={suggestion.kind} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Number">
            <Input
              key={suggestion.number}
              type="number"
              name="number"
              min={1}
              defaultValue={suggestion.number}
            />
          </Field>
          <Field label="Planned wars">
            <Input type="number" name="plannedWars" min={1} max={60} defaultValue={12} />
          </Field>
          <Field label="Starts on">
            <Input type="date" name="startsOn" />
          </Field>
          <Field label="Ends on">
            <Input type="date" name="endsOn" />
          </Field>
        </div>
      </FormDialog>
    </>
  );
}

/** One global (attack or defense) of a season: shows it and lets an admin or officer set or remove it. */
/**
 * Picks the champions a global applies to: type to search, tick to add, untick to remove. Every
 * control is a checkbox so the surrounding form notices the change; the ids travel in one field.
 */
export function ChampionSetField({
  catalog,
  defaultIds,
  name = "championIds",
  label = "Champions it applies to",
  max,
}: {
  catalog: readonly { id: number; name: string }[];
  defaultIds: readonly number[];
  /** Name of the hidden field that carries the ids. */
  name?: string;
  label?: string;
  /** At most this many champions can be picked. */
  max?: number;
}) {
  const [ids, setIds] = useState<number[]>([...defaultIds]);
  const [query, setQuery] = useState("");
  const [note, setNote] = useState<string | undefined>();
  /** Text with commas is a list of names: the champions found are added, the rest stays to fix. */
  const onSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (!/[,;]/.test(value)) {
      setNote(undefined);
      setQuery(value);
      return;
    }
    const pasted = (event.nativeEvent as InputEvent).inputType === "insertFromPaste";
    const parts = splitNameList(value);
    // While typing, the last name is still being written: it stays in the field.
    const inProgress = !pasted && !/[,;]\s*$/.test(value) ? parts.pop() : undefined;
    const { ids: found, unresolved } = resolveNameList(parts, catalog);
    setIds((current) => [...current, ...found.filter((id) => !current.includes(id))]);
    setQuery([...unresolved, ...(inProgress ? [inProgress] : [])].join(", "));
    setNote(
      found.length === 0 && unresolved.length === 0
        ? undefined
        : `${found.length} added${unresolved.length > 0 ? `. Not found or unclear: ${unresolved.join(", ")}` : ""}`,
    );
  };
  const toggle = (id: number) =>
    setIds((current) =>
      current.includes(id)
        ? current.filter((x) => x !== id)
        : max !== undefined && current.length >= max
          ? current
          : [...current, id],
    );
  const byId = new Map(catalog.map((champion) => [champion.id, champion.name]));
  const matches =
    query.trim() === "" ? [] : searchByName(catalog, query, (champion) => champion.name, 30);
  // Enter ticks or unticks the highlighted champion and keeps the search for the next one.
  const keys = useResultKeys(matches, (champion) => toggle(champion.id), `${useId()}-global`);
  return (
    <div className="text-small text-fg-muted flex min-w-0 flex-col gap-2">
      <span>
        {label} ({ids.length}
        {max === undefined ? "" : `/${max}`})
      </span>
      <input type="hidden" name={name} value={ids.join(",")} />
      <SearchField
        aria-label="Search champion"
        placeholder="Search champion to add"
        autoComplete="off"
        value={query}
        {...keys.fieldProps}
        onKeyDown={keys.onKeyDown}
        onChange={onSearchChange}
      />
      <p className="text-caption">Tip: paste a list separated by commas to add them all at once.</p>
      {note && (
        <p role="status" className={note.includes("Not found") ? "text-danger" : "text-fg"}>
          {note}
        </p>
      )}
      {matches.length > 0 && (
        <ul
          aria-label="Results"
          className="border-line flex max-h-40 flex-col overflow-y-auto rounded-md border"
        >
          {matches.map((champion, index) => (
            <li key={champion.id} id={keys.optionId(index)}>
              <label
                className={`hover:bg-surface-2 text-fg flex min-h-10 cursor-pointer items-center gap-2 px-3 ${index === keys.active ? "bg-surface-2" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={ids.includes(champion.id)}
                  onChange={() => toggle(champion.id)}
                />
                {champion.name}
              </label>
            </li>
          ))}
        </ul>
      )}
      {ids.length > 0 && (
        <ul aria-label="Selected champions" className="flex flex-wrap gap-1.5">
          {ids.map((id) => (
            <li key={id}>
              <label className="border-line bg-surface-2 text-fg flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1">
                <input type="checkbox" checked onChange={() => toggle(id)} />
                {byId.get(id) ?? `#${id}`}
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function GlobalEditor({
  seasonId,
  side,
  global,
  tags,
  catalog,
  canEdit,
}: {
  seasonId: number;
  side: "attack" | "defense";
  global: GlobalView | undefined;
  /** Tags in the catalog, as suggestions. */
  tags: readonly string[];
  /** Every champion, to pick the ones the global applies to. */
  catalog: readonly { id: number; name: string }[];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [saveState, save, savePending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await saveGlobal(previous, data);
      if (result.ok) setEditing(false);
      return result;
    },
    initial,
  );
  const [removeState, remove, removePending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await removeGlobal(previous, data);
      if (result.ok) setRemoving(false);
      return result;
    },
    initial,
  );
  const title = side === "defense" ? "Defense global" : "Attack global";
  const tagLabel = side === "defense" ? "Defender tag" : "Attacker tag";
  return (
    <section
      aria-label={title}
      className="rounded-card border-line bg-surface flex flex-col gap-2 border p-4"
    >
      <div className="flex items-center gap-2">
        <h3 className="heading flex items-center gap-2 text-[15px] font-bold">
          <Globe aria-hidden className="size-4" /> {title}
        </h3>
        {canEdit && (
          <div className="ml-auto flex gap-2">
            <Button size="sm" onClick={() => setEditing(true)}>
              <Pencil aria-hidden /> {global ? "Edit" : "Add"}
            </Button>
            {global && (
              <Button size="sm" variant="danger" onClick={() => setRemoving(true)}>
                <Trash2 aria-hidden /> Remove
              </Button>
            )}
          </div>
        )}
      </div>
      {global ? (
        <>
          <p className="text-body-strong">{global.name}</p>
          {global.tag !== "" && (
            <p className="text-small text-fg-muted">
              {tagLabel}: <span className="text-fg">{global.tag}</span>
            </p>
          )}
          {global.championIds.length > 0 && (
            <p className="text-small text-fg-muted">
              Champions:{" "}
              <span className="text-fg">
                {global.championIds
                  .map((id) => catalog.find((champion) => champion.id === id)?.name ?? `#${id}`)
                  .join(", ")}
              </span>
            </p>
          )}
          <ul className="flex flex-col gap-1">
            {global.lines.map((line) => (
              <li key={line} className="text-small text-fg-muted">
                {line}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-small text-fg-muted">Not set for this season.</p>
      )}

      <FormDialog
        open={editing}
        onClose={() => setEditing(false)}
        title={title}
        description={`The buff set the season applies to ${side === "defense" ? "defenders" : "attackers"} that carry the tag.`}
        pending={savePending}
        feedback={<Feedback state={saveState} />}
        onSubmit={(event) => submit(event, save)}
      >
        <input type="hidden" name="seasonId" value={seasonId} />
        <input type="hidden" name="side" value={side} />
        <Field label="Name">
          <Input
            name="name"
            defaultValue={global?.name ?? ""}
            placeholder="Genesis (2026) - 3"
            maxLength={120}
          />
        </Field>
        <ChampionSetField catalog={catalog} defaultIds={global?.championIds ?? []} />
        <Field label={`${tagLabel} (optional)`}>
          <Input
            name="tag"
            list={`tags-${side}`}
            defaultValue={global?.tag ?? ""}
            placeholder="Genesis2026"
            maxLength={80}
          />
          <datalist id={`tags-${side}`}>
            {tags.map((tag) => (
              <option key={tag} value={tag} />
            ))}
          </datalist>
        </Field>
        <Field label="Effects (one per line)">
          <textarea
            name="lines"
            rows={5}
            defaultValue={global?.lines.join("\n") ?? ""}
            className="border-line bg-bg text-small text-fg focus:border-accent-ink min-w-0 rounded-md border p-3 outline-none"
          />
        </Field>
      </FormDialog>

      <Dialog open={removing} onOpenChange={setRemoving}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <DialogForm action={remove}>
            <DialogHeader>
              <DialogTitle>Remove this global?</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <input type="hidden" name="seasonId" value={seasonId} />
              <input type="hidden" name="side" value={side} />
              <DialogDescription>
                “{global?.name}” will be removed from this season.
              </DialogDescription>
            </DialogBody>
            <DialogFooter message={!removeState.ok && <Feedback state={removeState} />}>
              <Button type="submit" variant="danger" loading={removePending}>
                <Trash2 aria-hidden /> Remove
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </DialogForm>
        </DialogContent>
      </Dialog>
    </section>
  );
}
