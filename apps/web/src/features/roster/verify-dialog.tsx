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
import { Input, NativeSelect } from "@mcoc/ui/input";
import { Check } from "lucide-react";
import { useActionState } from "react";

import { verifyRosterEntries, type RosterActionState } from "./actions";
import { MAX_SIGNATURE_LABEL, rankChoices } from "./verify-options";
import type { RosterCardData } from "./types";

const initial: RosterActionState = { ok: false };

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
        <DialogForm action={action}>
          <DialogHeader>
            <DialogTitle>Verify {entries.length} champions</DialogTitle>
            <DialogDescription>
              The screenshot did not show the rank or signature of these champions, so they were
              filled in with the usual values. Set the real value for all of them, or confirm the
              values as they are. A champion that does not reach the value you type keeps its own
              maximum.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <input type="hidden" name="memberId" value={memberId} />
            {entries.map((entry) => (
              <input key={entry.id} type="hidden" name="entryId" value={entry.id} />
            ))}
            <div className="grid grid-cols-2 gap-3">
              <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
                Rank
                <NativeSelect name="rank" defaultValue="">
                  <option value="">Leave as is</option>
                  {rankChoices.map((rank) => (
                    <option key={rank} value={rank}>
                      R{rank}
                    </option>
                  ))}
                </NativeSelect>
              </label>
              <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1">
                Signature
                <Input
                  name="signature"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_SIGNATURE_LABEL}
                  placeholder="Leave as is"
                />
              </label>
            </div>
          </DialogBody>
          <DialogFooter
            message={
              state.message &&
              !state.ok && (
                <p role="alert" className="text-small text-danger">
                  {state.message}
                </p>
              )
            }
          >
            <Button type="submit" name="intent" value="apply" variant="primary" loading={pending}>
              Set values
            </Button>
            <Button type="submit" name="intent" value="confirm" loading={pending}>
              <Check aria-hidden /> They are all correct
            </Button>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
