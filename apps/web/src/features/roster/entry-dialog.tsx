"use client";

import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { ActionButton } from "@mcoc/ui/action-button";
import { Button } from "@mcoc/ui/button";
import { championClassLabels, championInitials } from "@mcoc/ui/champion-card";
import { Chip } from "@mcoc/ui/chip";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import { ClassIcon } from "@mcoc/ui/class-icon";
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
import { Input, NativeSelect } from "@mcoc/ui/input";
import { focusField } from "@mcoc/ui/lib/focus-field";
import { Notice } from "@mcoc/ui/notice";
import { Plus, Trash2 } from "lucide-react";
import { startTransition, useActionState, useRef, useState, type FormEvent } from "react";

import type { AscensionLimits } from "@/features/game/limits";

import { removeRosterEntry, saveRosterEntry, type RosterActionState } from "./actions";
import { ChampionBuildTips } from "./champion-build-tips";
import { ChampionPicker } from "./champion-picker";
import { findOtherRarities, findOwned, ownedSummary } from "./owned";
import {
  ascensionLabel,
  ascensionOptionsFor,
  defaultRankFor,
  maxSignatureFor,
  normalizeSignature,
  maxRankFor,
  rankOptionsFor,
  starOptionsFor,
} from "./schema";
import type { ChampionOption, OwnedEntry, RosterCardData } from "./types";

/** A new entry starts maxed: most champions in a roster are (clamped to the rarity chosen). */
const MAX_DEFAULT = 200;

/** The form as it was left by a link to a relic, to find it again on the way back. */
export interface EntryDraft {
  /** The entry being edited; absent when adding. */
  entryId?: number | undefined;
  championId?: number | undefined;
  stars: number;
  rank: number;
  signature: string;
  ascension: number;
  /** Where the dialog was scrolled. */
  top?: number | undefined;
}

/** The name under which the dialog is saved when a link leaves it. */
export const ROSTER_CARD = "roster";

const initial: RosterActionState = { ok: false };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
      {label}
      {children}
    </label>
  );
}

function Feedback({ state }: { state: RosterActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={state.ok ? "text-small text-fg-muted" : "text-small text-danger"}
    >
      {state.message}
    </p>
  );
}

/**
 * Sends the form to the action without letting React reset it afterwards: a reset puts every select back
 * on its first option (R6, 7★), whatever the user had chosen, when the save is refused.
 */
function submitWithoutReset(
  event: FormEvent<HTMLFormElement>,
  action: (formData: FormData) => void,
) {
  event.preventDefault();
  const submitter = (event.nativeEvent as SubmitEvent).submitter;
  const data = new FormData(
    event.currentTarget,
    submitter instanceof HTMLElement ? submitter : null,
  );
  startTransition(() => action(data));
}

/**
 * Add a champion (search, then stars / rank / signature / ascension) or edit an entry. When
 * editing, the champion and star level identify the entry and cannot change: to move an entry to
 * another star level, remove it and add it again. "Save and add another" keeps the dialog open
 * with the same stars, rank and ascension for quick bulk entry.
 *
 * Adding a champion the member already has at those stars would overwrite it, so the dialog says so,
 * starts from the entry's own values and calls the save "Update". The other rarities the member has of
 * that champion show as chips; a tap switches to that entry.
 */
export function EntryDialog({
  memberId,
  champions,
  existing,
  entry,
  ascensionLimits,
  open,
  onOpenChange,
  onRemove,
  draft,
}: {
  draft?: EntryDraft | undefined;
  ascensionLimits: AscensionLimits;
  memberId: number;
  champions: readonly ChampionOption[];
  /** Every entry of the member's roster. */
  existing: readonly OwnedEntry[];
  /** The entry being edited; empty when adding. */
  entry: RosterCardData | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRemove: (entry: RosterCardData) => void;
}) {
  const [picked, setPicked] = useState<ChampionOption | undefined>(() =>
    entry ? undefined : champions.find((option) => option.id === draft?.championId),
  );
  const [stars, setStars] = useState(draft?.stars ?? entry?.stars ?? 7);
  // Empty until the user picks one: then the default follows the rarity.
  const [rank, setRank] = useState<number | undefined>(draft?.rank ?? entry?.rank);
  const [ascension, setAscension] = useState(draft?.ascension ?? entry?.ascension ?? 0);
  const [signature, setSignature] = useState(
    draft?.signature ?? String(entry?.signature ?? MAX_DEFAULT),
  );
  const [signatureKey, setSignatureKey] = useState(0);
  // Changes made on top of an entry the member already has. Kept apart from the choices above, so
  // those still apply to the next new champion.
  const [changes, setChanges] = useState<{
    rank?: number;
    signature?: string;
    ascension?: number;
  }>(() =>
    draft ? { rank: draft.rank, signature: draft.signature, ascension: draft.ascension } : {},
  );
  const pick = (next: ChampionOption | undefined) => {
    setPicked(next);
    setChanges({});
  };

  const champion: ChampionOption | undefined = entry ?? picked;
  // iOS opens the keyboard only for a focus that happens inside the tap. "Add another" saves first
  // and shows the search later, so the tap focuses this hidden field, and the search takes the
  // focus from it: the keyboard stays open in between.
  const keyboardHolder = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState(
    async (previous: RosterActionState, formData: FormData) => {
      const result = await saveRosterEntry(previous, formData);
      if (result.ok) {
        if (formData.get("intent") === "another") {
          pick(undefined);
          setSignature(String(MAX_DEFAULT));
          setSignatureKey((key) => key + 1);
        } else {
          onOpenChange(false);
        }
      } else {
        // Refused: the champion stays chosen, so nothing is waiting for the keyboard.
        keyboardHolder.current?.blur();
      }
      return result;
    },
    initial,
  );
  // Only the star levels the champion has; a leftover choice above its maximum falls back to it.
  const starChoices = starOptionsFor(champion?.maxRarity ?? null);
  const shownStars = starChoices.includes(stars) ? stars : (starChoices[0] ?? stars);
  // Ascension depends on the rarity: lower rarities have fewer levels, or none.
  const ascensionChoices = ascensionOptionsFor(shownStars, ascensionLimits);
  const owned = !entry && champion ? findOwned(existing, champion.id, shownStars) : undefined;
  const chosenRank = owned ? (changes.rank ?? owned.rank) : rank;
  const shownRank =
    chosenRank === undefined
      ? defaultRankFor(shownStars)
      : Math.min(chosenRank, maxRankFor(shownStars));
  const others = !entry && champion ? findOtherRarities(existing, champion.id, shownStars) : [];
  const chooseStars = (value: number) => {
    setStars(value);
    setChanges({});
  };
  const signatureMax = maxSignatureFor(shownStars);
  const shownSignature = normalizeSignature(
    owned ? (changes.signature ?? String(owned.signature)) : signature,
    signatureMax,
  );
  const shownAscension = Math.min(
    owned ? (changes.ascension ?? owned.ascension) : ascension,
    ascensionChoices.length - 1,
  );

  const body = useRef<HTMLDivElement>(null);
  const startAt = useRef(draft?.top);
  const scrollBack = () => {
    if (body.current && startAt.current) body.current.scrollTop = startAt.current;
    startAt.current = undefined;
  };
  const leaving: EntryDraft = {
    entryId: entry?.id,
    championId: entry ? entry.championId : champion?.id,
    stars: shownStars,
    rank: shownRank,
    signature: shownSignature,
    ascension: shownAscension,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(92vw,560px)]">
        <DialogForm onSubmit={(event) => submitWithoutReset(event, action)}>
          <DialogHeader>
            <DialogTitle>{entry ? "Edit champion" : "Add to roster"}</DialogTitle>
            <DialogDescription>
              {entry
                ? "Change stars, rank, signature or ascension."
                : "Adding a champion you already have at the same stars updates it."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody
            ref={body}
            data-scroll-key={ROSTER_CARD}
            data-scroll-data={JSON.stringify(leaving)}
          >
            <input type="hidden" name="memberId" value={memberId} />
            {champion && (
              // An entry's own id is the roster entry; the champion is what it points to.
              <input
                type="hidden"
                name="championId"
                value={entry ? entry.championId : champion.id}
              />
            )}
            {entry && <input type="hidden" name="entryId" value={entry.id} />}
            {!entry && (
              <input
                ref={keyboardHolder}
                aria-hidden
                tabIndex={-1}
                autoComplete="off"
                readOnly={false}
                className="sr-only"
                onChange={() => undefined}
                value=""
              />
            )}

            {champion ? (
              <div className="border-line bg-bg flex items-center gap-3 rounded-md border p-3">
                <div
                  className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border-2 border-[var(--cls)]"
                  style={
                    {
                      "--cls": `var(--class-${champion.championClass})`,
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--cls) 26%, var(--surface)) 0%, var(--surface) 100%)",
                    } as React.CSSProperties
                  }
                >
                  <span aria-hidden className="heading text-[26px] text-[var(--cls)] normal-case">
                    {championInitials(champion.name)}
                  </span>
                  <ChampionPortrait
                    src={champion.portraitUrl}
                    fallbackSrc={champion.imageUrl}
                    className="absolute inset-0 size-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-body-strong truncate">{champion.name}</p>
                  <p className="text-small text-fg-muted flex items-center gap-1.5">
                    <ClassIcon championClass={champion.championClass} size={12} />
                    {championClassLabels[champion.championClass]}
                  </p>
                </div>
                {!entry && (
                  <Button size="sm" onClick={() => pick(undefined)}>
                    Change
                  </Button>
                )}
              </div>
            ) : (
              <ChampionPicker champions={champions} onPick={pick} />
            )}

            {owned && (
              <Notice role="status" className="text-small text-fg p-3">
                Already in this roster: {ownedSummary(owned)}
              </Notice>
            )}

            {others.length > 0 && (
              <div
                role="group"
                aria-label="Also in this roster"
                className="flex flex-wrap items-center gap-2"
              >
                <span aria-hidden className="text-small text-fg-muted">
                  Also in this roster
                </span>
                {others.map((other) => (
                  <Chip
                    key={other.stars}
                    aria-pressed={undefined}
                    onClick={() => chooseStars(other.stars)}
                  >
                    {other.stars}★ · R{other.rank}
                  </Chip>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field label="Rarity">
                <NativeSelect
                  name="stars"
                  value={shownStars}
                  onChange={(event) => chooseStars(Number(event.target.value))}
                >
                  {starChoices.map((value) => (
                    <option key={value} value={value}>
                      {value}★
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Rank">
                <NativeSelect
                  name="rank"
                  value={shownRank}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (owned) setChanges((current) => ({ ...current, rank: value }));
                    else setRank(value);
                  }}
                >
                  {rankOptionsFor(shownStars).map((value) => (
                    <option key={value} value={value}>
                      R{value}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={`Signature (0–${signatureMax})`}>
                <Input
                  key={signatureKey}
                  name="signature"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  onFocus={(event) => event.currentTarget.select()}
                  value={shownSignature}
                  onChange={(event) => {
                    const value = normalizeSignature(event.target.value, signatureMax);
                    if (owned) setChanges((current) => ({ ...current, signature: value }));
                    else setSignature(value);
                  }}
                />
              </Field>
              <Field label="Ascension">
                {ascensionChoices.length === 1 && (
                  <input type="hidden" name="ascension" value={0} />
                )}
                <NativeSelect
                  name={ascensionChoices.length > 1 ? "ascension" : undefined}
                  value={shownAscension}
                  disabled={ascensionChoices.length === 1}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (owned) setChanges((current) => ({ ...current, ascension: value }));
                    else setAscension(value);
                  }}
                >
                  {ascensionChoices.map((value) => (
                    <option key={value} value={value}>
                      {ascensionLabel(value)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>

            {champion && (
              <ChampionBuildTips
                championId={entry ? entry.championId : champion.id}
                championClass={champion.championClass}
                stars={shownStars}
                onReady={scrollBack}
              />
            )}
          </DialogBody>

          <DialogFooter message={<Feedback state={state} />}>
            <Button type="submit" variant="primary" loading={pending} disabled={!champion}>
              {owned ? "Update" : "Save"}
            </Button>
            {!entry && (
              <Button
                type="submit"
                name="intent"
                value="another"
                aria-label={`${owned ? "Update" : "Save"} and add another`}
                onClick={() => {
                  if (keyboardHolder.current) focusField(keyboardHolder.current);
                }}
                loading={pending}
                disabled={!champion}
              >
                <Plus aria-hidden /> Add another
              </Button>
            )}
            <DialogClose asChild>
              <Button>{entry ? "Cancel" : "Close"}</Button>
            </DialogClose>
            {entry && (
              <ActionButton
                action="remove"
                label="Remove"
                className="ml-auto"
                onClick={() => {
                  onOpenChange(false);
                  onRemove(entry);
                }}
              />
            )}
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}

/** Asks before removing an entry. */
export function ConfirmRemoveDialog({
  memberId,
  entry,
  onClose,
}: {
  memberId: number;
  entry: RosterCardData | undefined;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (previous: RosterActionState, formData: FormData) => {
      const result = await removeRosterEntry(previous, formData);
      if (result.ok) onClose();
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, Boolean(entry), initial);
  return (
    <Dialog open={Boolean(entry)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="md:w-[min(92vw,440px)]">
        {entry && (
          <DialogForm action={action}>
            <DialogHeader>
              <DialogTitle>Remove from roster?</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <input type="hidden" name="memberId" value={memberId} />
              <input type="hidden" name="entryId" value={entry.id} />
              <DialogDescription>
                {entry.name} {entry.stars}★ R{entry.rank} will be removed from this roster. You can
                add it again later.
              </DialogDescription>
            </DialogBody>
            <DialogFooter message={!shown.ok && <Feedback state={shown} />}>
              <Button type="submit" variant="danger" loading={pending}>
                <Trash2 aria-hidden /> Remove
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </DialogFooter>
          </DialogForm>
        )}
      </DialogContent>
    </Dialog>
  );
}
