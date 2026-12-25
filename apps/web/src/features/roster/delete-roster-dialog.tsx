"use client";

import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteMemberRoster } from "./actions";
import { deletionLines } from "./delete-roster-lines";
import type { RosterDeletionPreview } from "./delete-roster";

/** Asks before wiping a whole roster, and says what goes with it. */
export function DeleteRosterDialog({
  memberId,
  memberName,
  preview,
  open,
  onOpenChange,
}: {
  memberId: number;
  memberName: string;
  preview: RosterDeletionPreview;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | undefined>();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
        if (!next) setError(undefined);
      }}
      title={`Delete ${memberName}'s whole roster?`}
      description={
        <span className="flex flex-col gap-3">
          <span>This cannot be undone. It permanently deletes:</span>
          <span className="rounded-card border-danger bg-danger/10 text-fg flex flex-col gap-1.5 border p-3">
            {deletionLines(preview).map((line) => (
              <span key={line}>• {line}</span>
            ))}
          </span>
          <span>
            The player, their account and finished wars stay as they are.
            {error && <span className="text-danger block pt-2">{error}</span>}
          </span>
        </span>
      }
      confirmLabel={
        <>
          <Trash2 aria-hidden /> Delete roster
        </>
      }
      closeOnConfirm={false}
      pending={pending}
      onConfirm={() =>
        start(async () => {
          const result = await deleteMemberRoster(memberId);
          if (result.ok) onOpenChange(false);
          else setError(result.message ?? "Could not delete the roster.");
        })
      }
    />
  );
}
