"use client";

import type { AllianceMember } from "@mcoc/db/schema";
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
import { NativeSelect } from "@mcoc/ui/input";
import { SwitchRow } from "@mcoc/ui/switch";
import { Copy } from "lucide-react";
import { toast } from "@mcoc/ui/toast";
import { useActionState, useEffect, useMemo, useState, type ReactNode } from "react";

import { copyPlayersToAlliance, previewCopy, type ActionState, type CopyPreview } from "./actions";
import {
  classifyCopy,
  freePlaces,
  overflow,
  suggestBattlegroup,
  type CopyVerdict,
} from "./copy-plan";
import { Field } from "./member-fields";

const initial: ActionState = { ok: false };

export interface CopyDestination {
  id: number;
  title: string;
}

/**
 * Copies players of this alliance into another one. One dialog for a single player (opened from
 * their row) and for several (opened from the toolbar): `initialIds` says who starts selected.
 */
export function CopyPlayersDialog({
  open,
  onOpenChange,
  members,
  destinations,
  initialIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: readonly AllianceMember[];
  destinations: readonly CopyDestination[];
  initialIds?: readonly number[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(92vw,560px)]">
        {/* Mounted only while open, so every opening starts from the destination as it is now. */}
        <CopyForm
          members={members}
          destinations={destinations}
          initialIds={initialIds}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function CopyForm({
  members,
  destinations,
  initialIds,
  onDone,
}: {
  members: readonly AllianceMember[];
  destinations: readonly CopyDestination[];
  initialIds?: readonly number[] | undefined;
  onDone: () => void;
}) {
  const [destinationId, setDestinationId] = useState(destinations[0]?.id);
  const [loaded, setLoaded] = useState<{ id: number; preview: CopyPreview | null }>();
  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await copyPlayersToAlliance(previous, formData);
      if (result.ok) {
        toast.success(result.message ?? "Done");
        onDone();
      }
      return result;
    },
    initial,
  );

  useEffect(() => {
    if (destinationId === undefined) return;
    let current = true;
    void previewCopy(destinationId).then((preview) => {
      if (current) setLoaded({ id: destinationId, preview });
    });
    return () => {
      current = false;
    };
  }, [destinationId]);

  const ready = loaded !== undefined && loaded.id === destinationId;
  const single = initialIds?.length === 1;
  const field = (
    <Field label="Destination">
      <NativeSelect
        name="destinationId"
        value={destinationId ?? ""}
        onChange={(event) => setDestinationId(Number(event.target.value))}
      >
        {destinations.map((destination) => (
          <option key={destination.id} value={destination.id}>
            {destination.title}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
  const message = state.message && !state.ok && (
    <p role="alert" className="text-small text-danger">
      {state.message}
    </p>
  );

  return (
    <DialogForm action={action}>
      <DialogHeader>
        <DialogTitle>
          {single ? `Copy ${members[0]?.inGameName ?? "player"}` : "Copy players"} to another
          alliance
        </DialogTitle>
        <DialogDescription>
          Name, role, roster and account link are copied. War, defense and seasons stay here, and
          the player stays here too.
        </DialogDescription>
      </DialogHeader>
      {ready && loaded.preview ? (
        <CopyList
          key={destinationId}
          members={members}
          preview={loaded.preview}
          initialIds={initialIds}
          destinationField={field}
          pending={pending}
          message={message}
        />
      ) : (
        <>
          <DialogBody>
            {field}
            {ready ? (
              <p role="alert" className="text-small text-danger">
                The destination is not available.
              </p>
            ) : (
              <p className="text-small text-fg-muted">Loading the destination…</p>
            )}
          </DialogBody>
          <DialogFooter message={message}>
            <Button type="submit" variant="primary" disabled>
              Copy
            </Button>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </>
      )}
    </DialogForm>
  );
}

function CopyList({
  members,
  preview,
  initialIds,
  destinationField,
  pending,
  message,
}: {
  members: readonly AllianceMember[];
  preview: CopyPreview;
  initialIds?: readonly number[] | undefined;
  destinationField: ReactNode;
  pending: boolean;
  message: ReactNode;
}) {
  const { targets, sourceRosters } = preview;
  const verdicts = useMemo(() => {
    const map = new Map<number, CopyVerdict>();
    for (const member of members) map.set(member.id, classifyCopy(member, targets));
    return map;
  }, [members, targets]);
  // Who starts selected and where they go, until the admin changes it.
  const defaults = useMemo(() => {
    const chosen: { battlegroup: number }[] = [];
    const on = new Set<number>();
    const groups: Record<number, number> = {};
    for (const member of members) {
      groups[member.id] = suggestBattlegroup(member, targets, chosen);
      const wanted = initialIds === undefined || initialIds.includes(member.id);
      if (wanted && verdicts.get(member.id)?.kind !== "skip") {
        on.add(member.id);
        chosen.push({ battlegroup: groups[member.id] ?? member.battlegroup });
      }
    }
    return { on, groups };
  }, [members, targets, verdicts, initialIds]);
  const [toggled, setToggled] = useState<Record<number, boolean>>({});
  const [moved, setMoved] = useState<Record<number, number>>({});
  const isOn = (id: number) => toggled[id] ?? defaults.on.has(id);
  const groupOf = (member: AllianceMember) =>
    moved[member.id] ?? defaults.groups[member.id] ?? member.battlegroup;

  const picked = members.filter((m) => isOn(m.id));
  const problem = overflow(
    picked.map((m) => ({ battlegroup: groupOf(m) })),
    targets,
  );
  const free = freePlaces(targets);
  const replaced = picked.filter((m) => {
    const verdict = verdicts.get(m.id);
    if (verdict?.kind !== "reactivate") return false;
    return (targets.find((t) => t.id === verdict.targetId)?.roster ?? 0) > 0;
  });

  return (
    <>
      <DialogBody>
        {destinationField}
        <p className="text-small text-fg-muted">
          Free places there: {[1, 2, 3].map((bg) => `BG${bg} ${free.perGroup[bg]}`).join(" · ")}
        </p>
        <div className="divide-line divide-y">
          {members.map((member) => {
            const verdict = verdicts.get(member.id);
            const skip = verdict?.kind === "skip";
            const roster = sourceRosters[member.id] ?? 0;
            const back =
              verdict?.kind === "reactivate"
                ? targets.find((t) => t.id === verdict.targetId)
                : undefined;
            return (
              <SwitchRow
                key={member.id}
                title={member.inGameName}
                description={
                  skip
                    ? `Left out: ${verdict.reason}`
                    : `${roster} ${roster === 1 ? "champion" : "champions"}${
                        back ? " · comes back, their roster there is replaced" : ""
                      }`
                }
                checked={isOn(member.id)}
                disabled={skip}
                onCheckedChange={(checked) =>
                  setToggled((current) => ({ ...current, [member.id]: checked }))
                }
                action={
                  !skip && (
                    <NativeSelect
                      aria-label={`Battlegroup of ${member.inGameName} there`}
                      className="w-24"
                      value={groupOf(member)}
                      onChange={(event) =>
                        setMoved((current) => ({
                          ...current,
                          [member.id]: Number(event.target.value),
                        }))
                      }
                    >
                      {[1, 2, 3].map((bg) => {
                        // Room left there once the others chosen for it are counted.
                        const left =
                          (free.perGroup[bg] ?? 0) -
                          picked.filter((other) => other.id !== member.id && groupOf(other) === bg)
                            .length;
                        return (
                          <option
                            key={bg}
                            value={bg}
                            disabled={left <= 0 && groupOf(member) !== bg}
                          >
                            BG{bg}
                          </option>
                        );
                      })}
                    </NativeSelect>
                  )
                }
              />
            );
          })}
        </div>
        {picked.map((member) => (
          <input
            key={member.id}
            type="hidden"
            name="choice"
            value={`${member.id}:${groupOf(member)}`}
          />
        ))}
        {problem && (
          <p role="alert" className="text-small text-danger">
            {problem === "alliance"
              ? "The destination does not have room for so many players."
              : `BG${problem.battlegroup} there does not have room for so many players. Pick another battlegroup.`}
          </p>
        )}
        {replaced.length > 0 && (
          <p className="text-small text-fg-muted">
            {replaced.map((m) => m.inGameName).join(", ")} {replaced.length === 1 ? "was" : "were"}{" "}
            removed there: they come back and their old roster there is replaced by this one.
          </p>
        )}
      </DialogBody>
      <DialogFooter message={message}>
        <Button
          type="submit"
          variant="primary"
          loading={pending}
          disabled={picked.length === 0 || problem !== null}
        >
          {picked.length === 0
            ? "Copy"
            : picked.length === 1
              ? "Copy player"
              : `Copy ${picked.length} players`}
        </Button>
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
      </DialogFooter>
    </>
  );
}

/** The toolbar button: copy several players at once. */
export function CopyPlayersButton({
  members,
  destinations,
}: {
  members: readonly AllianceMember[];
  destinations: readonly CopyDestination[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} disabled={members.length === 0}>
        <Copy aria-hidden /> <span className="max-sm:sr-only">Copy players</span>
      </Button>
      <CopyPlayersDialog
        open={open}
        onOpenChange={setOpen}
        members={members}
        destinations={destinations}
      />
    </>
  );
}
