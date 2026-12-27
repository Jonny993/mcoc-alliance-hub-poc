"use client";

import { MAX_WAR_BANS, WAR_RESULTS, type WarResult } from "@mcoc/db/schema";
import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { ActionButton } from "@mcoc/ui/action-button";
import { Button } from "@mcoc/ui/button";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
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
import { Input, NativeSelect } from "@mcoc/ui/input";
import { SwitchRow } from "@mcoc/ui/switch";
import { CirclePlus, Lock, LockOpen, Settings2, Trash2 } from "lucide-react";
import { startTransition, useActionState, useState, useTransition } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import {
  ChampionSetField,
  type CatalogChampion,
  Feedback,
  Field,
  initial,
  submit,
} from "@/features/defense/season-forms";

import { saveTierSettings } from "@/features/calendar/actions";

import { deleteWar, openWar, reopenWar, updateWar } from "./actions";
import { remaining } from "./rules";
import { warResultLabels, type TierSettingsView, type WarView } from "./types";

const TIERS = [1, 2, 3] as const;

/** How a war ended: one of three, or nothing (pressing the chosen one again clears it). */
function ResultField({
  name,
  label,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultValue: WarResult | null;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-small text-fg-muted mb-1">{label}</legend>
      <input type="hidden" name={name} value={value ?? ""} />
      <div className="grid grid-cols-3 gap-2">
        {WAR_RESULTS.map((result) => (
          <Button
            key={result}
            type="button"
            size="sm"
            variant={value === result ? "primary" : "secondary"}
            aria-pressed={value === result}
            onClick={() => setValue(value === result ? null : result)}
          >
            {warResultLabels[result]}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

/** Opens the next war of the season: its tier (the previous war's, to change) and the opponent. */
export function OpenWar({
  seasonId,
  defaultTier,
  nextLabel,
  previous: last,
  moving = [],
  canEdit,
}: {
  seasonId: number;
  defaultTier: number;
  /** "War 3" or "Prep 3". */
  nextLabel: string;
  /** The latest war of the season, whose result is asked here. */
  previous?: { label: string; result: WarResult | null };
  /** Who plays in another battlegroup from this war on. */
  moving?: readonly { name: string; from: number; to: number }[];
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await openWar(previous, data);
      if (result.ok) setOpen(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, open, initial);
  if (!canEdit) return null;
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <CirclePlus aria-hidden /> Open {nextLabel}
      </Button>
      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Open ${nextLabel}`}
        description="The tier is the one of the previous war: change it if the alliance moved up or down. It applies to the three battlegroups. The players are then asked whether they joined the attack."
        submitLabel="Open war"
        pending={pending}
        feedback={!shown.ok && <Feedback state={shown} />}
        onSubmit={(event) => submit(event, action)}
      >
        <input type="hidden" name="seasonId" value={seasonId} />
        {last && (
          <p className="text-small text-fg-muted">
            {last.label} is closed by this: it stays as it is, to be looked at.
          </p>
        )}
        {moving.map((player) => (
          <p key={player.name} className="text-small text-danger">
            {player.name} moves from BG{player.from} to BG{player.to}: their defenders leave the BG
            {player.from} map.
          </p>
        ))}
        {last && (
          <ResultField
            name="previousResult"
            label={`How did ${last.label} end? (optional)`}
            defaultValue={last.result}
          />
        )}
        <Field label="Tier">
          <NativeSelect name="tier" defaultValue={defaultTier}>
            {TIERS.map((tier) => (
              <option key={tier} value={tier}>
                Tier {tier}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Opposing tag (optional)">
          <Input name="opponentTag" maxLength={10} placeholder="Tag" autoComplete="off" />
        </Field>
        <Field label="Opposing alliance (optional)">
          <Input name="opponent" maxLength={60} placeholder="Alliance name" autoComplete="off" />
        </Field>
      </FormDialog>
    </>
  );
}

/** Opens a closed war again, or closes it back, after a confirmation. */
export function ReopenWar({
  warId,
  label,
  closed,
}: {
  warId: number;
  label: string;
  /** False for a war that was reopened: the button closes it. */
  closed: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const Icon = closed ? LockOpen : Lock;
  const verb = closed ? "Reopen" : "Close";
  return (
    <>
      <Button size="sm" onClick={() => setAsking(true)}>
        <Icon aria-hidden /> {verb} {label}
      </Button>
      {error && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        tone="primary"
        title={`${verb} ${label}?`}
        description={
          closed
            ? "Officers can change it again, for example to add deaths or the result. It closes when the next war is opened."
            : "It goes back to being read-only."
        }
        confirmLabel={
          <>
            <Icon aria-hidden /> {verb}
          </>
        }
        pending={pending}
        closeOnConfirm={false}
        onConfirm={() => {
          const data = new FormData();
          data.set("warId", String(warId));
          data.set("reopen", String(closed));
          startTransition(async () => {
            const result = await reopenWar({ ok: false }, data);
            setError(result.ok ? undefined : result.message);
            setAsking(false);
          });
        }}
      />
    </>
  );
}

const pad = (value: number) => String(value).padStart(2, "0");
const clockTime = (at: Date) => `${pad(at.getHours())}:${pad(at.getMinutes())}`;

/** The instant of a clock time on the day of another one, on this device. */
function onDayOf(day: Date, time: string): string {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const at = new Date(day);
  at.setHours(hours, minutes, 0, 0);
  return at.toISOString();
}

/** Edits the tier, opponent and opposing bans of a war, and deletes it (after a confirmation). */
export function WarSettings({
  war,
  label,
  catalog,
  canEdit,
}: {
  war: WarView;
  label: string;
  catalog: readonly CatalogChampion[];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  // The time left at the moment the form is opened, when an officer had typed it.
  const [left, setLeft] = useState<{ hours: number; minutes: number }>();
  // The end as a time of this device's clock, when the form is opened.
  const [endTime, setEndTime] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await updateWar(previous, data);
      if (result.ok) setEditing(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, editing, initial);
  const [deleteState, remove, deletePending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await deleteWar(previous, data);
      if (result.ok) setDeleting(false);
      return result;
    },
    initial,
  );
  const deleteShown = useFreshResult(deleteState, deleting, initial);
  if (!canEdit) return null;
  return (
    <>
      <Button
        size="sm"
        onClick={() => {
          setLeft(
            war.attackEndsConfirmed && war.attackEndsAt
              ? remaining(war.attackEndsAt, new Date())
              : undefined,
          );
          setEndTime(war.attackEndsAt ? clockTime(war.attackEndsAt) : "");
          setEditing(true);
        }}
      >
        <Settings2 aria-hidden /> Settings
      </Button>
      <FormDialog
        open={editing}
        onClose={() => setEditing(false)}
        title={`${label} settings`}
        description="Tier, opposing alliance and the champions it banned (up to five). Fixed bans of the tier are the same for every alliance."
        pending={pending}
        feedback={!shown.ok && <Feedback state={shown} />}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const time = String(data.get("endsTime") ?? "");
          // Only this device knows its time zone, so it says which instant the time means.
          const changed = time !== endTime || data.has("keepEndTime");
          data.set(
            "endsAt",
            war.attackEndsAt && time && changed ? onDayOf(war.attackEndsAt, time) : "",
          );
          startTransition(() => action(data));
        }}
      >
        <input type="hidden" name="warId" value={war.id} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tier">
            <NativeSelect name="tier" defaultValue={war.tier}>
              {TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  Tier {tier}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Opposing tag (optional)">
            <Input
              name="opponentTag"
              maxLength={10}
              defaultValue={war.opponentTag}
              autoComplete="off"
            />
          </Field>
          <Field label="Opposing alliance">
            <Input name="opponent" maxLength={60} defaultValue={war.opponent} autoComplete="off" />
          </Field>
        </div>
        <ResultField name="result" label="Result" defaultValue={war.result} />
        <input
          type="hidden"
          name="endsInShown"
          value={left ? `${left.hours}:${left.minutes}` : ""}
        />
        {war.attackEndsAt && (
          <div className="flex flex-col gap-2">
            <Field label="Attack ends at">
              <Input type="time" name="endsTime" defaultValue={endTime} />
            </Field>
            <SwitchRow name="keepEndTime" title="Use this time for the next wars too" />
          </div>
        )}
        <fieldset className="flex flex-col gap-1">
          <legend className="text-small text-fg-muted mb-1">
            Attack ends in, as the game shows it (empty: unchanged)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hours">
              <Input type="number" name="endsInHours" min={0} max={48} defaultValue={left?.hours} />
            </Field>
            <Field label="Minutes">
              <Input
                type="number"
                name="endsInMinutes"
                min={0}
                max={59}
                defaultValue={left?.minutes}
              />
            </Field>
          </div>
        </fieldset>
        <ChampionSetField
          catalog={catalog}
          defaultIds={war.bannedIds}
          name="bannedIds"
          label="Banned by the opponent"
          max={MAX_WAR_BANS}
        />
        <Button
          type="button"
          variant="danger"
          size="sm"
          className="self-start"
          onClick={() => setDeleting(true)}
        >
          <Trash2 aria-hidden /> Delete {label}
        </Button>
      </FormDialog>

      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent className="md:w-[min(92vw,460px)]">
          <DialogForm action={remove}>
            <DialogHeader>
              <DialogTitle className="text-danger">Delete {label}?</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <input type="hidden" name="warId" value={war.id} />
              <DialogDescription>
                The whole plan of the three battlegroups (opposing defenders, attackers and notes)
                is deleted with it. This cannot be undone.
              </DialogDescription>
            </DialogBody>
            <DialogFooter message={!deleteShown.ok && <Feedback state={deleteShown} />}>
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

/** Fixed bans and ban-immune champions of one tier, of a period. */
function TierCard({
  periodId,
  settings,
  catalog,
  canEdit,
}: {
  periodId: number;
  settings: TierSettingsView;
  catalog: readonly CatalogChampion[];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await saveTierSettings(previous, data);
      if (result.ok) setEditing(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, editing, initial);
  const names = (ids: readonly number[]) =>
    ids.length === 0
      ? "none"
      : ids.map((id) => catalog.find((c) => c.id === id)?.name ?? `#${id}`).join(", ");
  return (
    <div className="border-line flex flex-col gap-1 rounded-md border p-3">
      <div className="flex items-center gap-2">
        <h4 className="heading text-[14px] font-bold whitespace-nowrap">Tier {settings.tier}</h4>
        <span className="text-small text-fg-muted">
          {settings.fixedBanIds.length} fixed + up to {MAX_WAR_BANS} bans per war
        </span>
        {canEdit && (
          <ActionButton
            action="edit"
            label="Edit"
            size="sm"
            className="ml-auto"
            onClick={() => setEditing(true)}
          />
        )}
      </div>
      <p className="text-small text-fg-muted">
        Fixed bans: <span className="text-fg">{names(settings.fixedBanIds)}</span>
      </p>
      <p className="text-small text-fg-muted">
        Immune to bans: <span className="text-fg">{names(settings.immuneIds)}</span>
      </p>
      <FormDialog
        open={editing}
        onClose={() => setEditing(false)}
        title={`Tier ${settings.tier}`}
        description="Champions nobody can attack with in any war of this tier, and the champions that bans never affect."
        pending={pending}
        feedback={!shown.ok && <Feedback state={shown} />}
        onSubmit={(event) => submit(event, action)}
      >
        <input type="hidden" name="periodId" value={periodId} />
        <input type="hidden" name="tier" value={settings.tier} />
        <ChampionSetField
          catalog={catalog}
          defaultIds={settings.fixedBanIds}
          name="fixedBanIds"
          label="Fixed bans"
        />
        <ChampionSetField
          catalog={catalog}
          defaultIds={settings.immuneIds}
          name="immuneIds"
          label="Immune to bans"
        />
      </FormDialog>
    </div>
  );
}

export function TierSettingsEditor({
  periodId,
  tiers,
  catalog,
  canEdit,
}: {
  periodId: number;
  tiers: readonly TierSettingsView[];
  catalog: readonly CatalogChampion[];
  canEdit: boolean;
}) {
  return (
    <section
      aria-label="Bans per tier"
      className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4"
    >
      <h3 className="heading text-[15px] font-bold">Bans per tier</h3>
      <p className="text-small text-fg-muted">
        Fixed bans and ban-immune champions of each tier. The same for every alliance. A war takes
        them from its tier; the next period starts with a copy.
      </p>
      {tiers.map((settings) => (
        <TierCard
          key={`${periodId}-${settings.tier}`}
          periodId={periodId}
          settings={settings}
          catalog={catalog}
          canEdit={canEdit}
        />
      ))}
    </section>
  );
}
