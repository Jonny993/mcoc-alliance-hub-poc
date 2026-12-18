"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@mcoc/ui/dialog";
import { Pencil, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import { deleteAlliance, renameAlliance, type ActionState } from "./actions";

const initial: ActionState = { ok: false };

/** The alliance name with an inline rename form and the (confirmed) delete action. */
export function AllianceHeader({
  allianceId,
  name,
  memberCount,
  canEdit,
}: {
  allianceId: number;
  name: string;
  memberCount: number;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [renameState, rename, renaming] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await renameAlliance(previous, formData);
      if (result.ok) setEditing(false);
      return result;
    },
    initial,
  );
  const [deleteState, remove, deleting] = useActionState(deleteAlliance, initial);

  return (
    <div className="flex flex-col gap-2">
      {editing ? (
        <form action={rename} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="allianceId" value={allianceId} />
          <label className="sr-only" htmlFor="alliance-name">
            Alliance name
          </label>
          <input
            id="alliance-name"
            name="name"
            defaultValue={name}
            required
            maxLength={40}
            autoFocus
            className="border-line bg-bg text-body text-fg focus:border-accent-ink h-10 min-w-0 flex-1 rounded-md border px-3 outline-none"
          />
          <Button type="submit" variant="primary" size="sm" disabled={renaming}>
            Save
          </Button>
          <Button size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <h2 className="heading text-fg min-w-0 flex-1 truncate text-[20px] font-bold">{name}</h2>
          {canEdit && (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Rename the alliance"
                onClick={() => setEditing(true)}
              >
                <Pencil aria-hidden />
              </Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="danger" size="icon" aria-label="Delete the alliance">
                    <Trash2 aria-hidden />
                  </Button>
                </DialogTrigger>
                <DialogContent className="md:w-[min(92vw,480px)]">
                  <div className="flex flex-col gap-4 p-5">
                    <DialogTitle>Delete {name}?</DialogTitle>
                    <DialogDescription>
                      This permanently removes the alliance, its {memberCount} member
                      {memberCount === 1 ? "" : "s"} and anything planned for it, such as the war
                      plans. It cannot be undone.
                    </DialogDescription>
                    {deleteState.message && (
                      <p role="alert" className="text-small text-danger">
                        {deleteState.message}
                      </p>
                    )}
                    <form action={remove} className="flex gap-2">
                      <input type="hidden" name="allianceId" value={allianceId} />
                      <Button type="submit" variant="danger" disabled={deleting}>
                        Delete the alliance
                      </Button>
                      <DialogClose asChild>
                        <Button>Cancel</Button>
                      </DialogClose>
                    </form>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      )}
      {renameState.message && !renameState.ok && (
        <p role="alert" className="text-small text-danger">
          {renameState.message}
        </p>
      )}
    </div>
  );
}
