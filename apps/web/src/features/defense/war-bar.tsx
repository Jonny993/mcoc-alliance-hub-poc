"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";

import { createWar, deleteWar, type DefenseActionState } from "./actions";

const initial: DefenseActionState = { ok: false };
const inputClass =
  "border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none";

/** Opens a war (tier pre-filled from the previous one) or deletes the selected one. */
export function WarActions({
  selected,
  defaultTier,
  canEdit,
}: {
  selected: { id: number; label: string } | undefined;
  defaultTier: number;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [tier, setTier] = useState(defaultTier);
  const [name, setName] = useState("");
  const [createState, create, createPending] = useActionState(
    async (previous: DefenseActionState, formData: FormData) => {
      const result = await createWar(previous, formData);
      if (result.ok && result.warId) {
        setCreating(false);
        setName("");
        router.push(`/defense?war=${result.warId}`);
      }
      return result;
    },
    initial,
  );
  const [deleteState, remove, deletePending] = useActionState(
    async (previous: DefenseActionState, formData: FormData) => {
      const result = await deleteWar(previous, formData);
      if (result.ok) {
        setDeleting(false);
        router.push("/defense");
      }
      return result;
    },
    initial,
  );

  if (!canEdit) return null;
  return (
    <>
      <Button
        size="sm"
        variant="primary"
        onClick={() => {
          setTier(defaultTier);
          setCreating(true);
        }}
      >
        <Plus aria-hidden /> Open a war
      </Button>
      {selected && (
        <Button size="sm" variant="danger" onClick={() => setDeleting(true)}>
          <Trash2 aria-hidden /> Delete war
        </Button>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              startTransition(() => create(data));
            }}
            className="flex flex-col gap-4 p-5"
          >
            <DialogTitle>Open a war</DialogTitle>
            <DialogDescription>
              The tier is the one of the previous war. Change it if this war is in another tier.
            </DialogDescription>
            <label className="text-small text-fg-muted flex flex-col gap-1">
              Tier
              <select
                name="tier"
                value={tier}
                onChange={(event) => setTier(Number(event.target.value))}
                className={inputClass}
              >
                {[1, 2, 3].map((value) => (
                  <option key={value} value={value}>
                    Tier {value}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-small text-fg-muted flex flex-col gap-1">
              Name (optional)
              <input
                name="name"
                value={name}
                maxLength={60}
                onChange={(event) => setName(event.target.value)}
                placeholder="Season 72, War 3"
                className={inputClass}
              />
            </label>
            {createState.message && !createState.ok && (
              <p role="alert" className="text-small text-danger">
                {createState.message}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={createPending}>
                Open war
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <form action={remove} className="flex flex-col gap-4 p-5">
            <DialogTitle>Delete this war?</DialogTitle>
            <DialogDescription>
              {selected?.label} will be deleted with its defense and its bans. This cannot be
              undone.
            </DialogDescription>
            <input type="hidden" name="warId" value={selected?.id ?? ""} />
            {deleteState.message && !deleteState.ok && (
              <p role="alert" className="text-small text-danger">
                {deleteState.message}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="submit" variant="danger" disabled={deletePending}>
                <Trash2 aria-hidden /> Delete
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
