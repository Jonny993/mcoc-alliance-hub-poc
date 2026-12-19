"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Check } from "lucide-react";
import { useActionState } from "react";

import { verifyRosterEntries, type RosterActionState } from "./actions";
import { MAX_SIGNATURE_LABEL, rankChoices } from "./verify-options";
import type { RosterCardData } from "./types";

const initial: RosterActionState = { ok: false };

const inputClass =
  "border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none";

/**
 * Fixes the numbers an import had to guess (rank and signature are not on the My Champions
 * screen) for all the entries in view at once. Blank fields are left as they are.
 */
export function VerifyDialog({
  memberId,
  entries,
  open,
  onOpenChange,
}: {
  memberId: number;
  /** The entries to verify: those in view with a guessed rank or signature. */
  entries: readonly RosterCardData[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [state, action, pending] = useActionState(
    async (previous: RosterActionState, formData: FormData) => {
      const result = await verifyRosterEntries(previous, formData);
      if (result.ok) onOpenChange(false);
      return result;
    },
    initial,
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(92vw,480px)]">
        <form action={action} className="flex flex-col gap-4 p-5">
          <DialogTitle>Verify {entries.length} champions</DialogTitle>
          <DialogDescription>
            The screenshot did not show the rank or signature of these champions, so they were
            filled in with the usual values. Set the real value for all of them, or confirm the
            values as they are. A champion that does not reach the value you type keeps its own
            maximum.
          </DialogDescription>
          <input type="hidden" name="memberId" value={memberId} />
          {entries.map((entry) => (
            <input key={entry.id} type="hidden" name="entryId" value={entry.id} />
          ))}
          <div className="grid grid-cols-2 gap-3">
            <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
              Rank
              <select name="rank" defaultValue="" className={inputClass}>
                <option value="">Leave as is</option>
                {rankChoices.map((rank) => (
                  <option key={rank} value={rank}>
                    R{rank}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
              Signature
              <input
                name="signature"
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_SIGNATURE_LABEL}
                placeholder="Leave as is"
                className={inputClass}
              />
            </label>
          </div>
          {state.message && !state.ok && (
            <p role="alert" className="text-small text-danger">
              {state.message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" name="intent" value="apply" variant="primary" disabled={pending}>
              Set values
            </Button>
            <Button type="submit" name="intent" value="confirm" disabled={pending}>
              <Check aria-hidden /> They are all correct
            </Button>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
