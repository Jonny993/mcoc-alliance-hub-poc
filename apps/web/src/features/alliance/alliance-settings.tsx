"use client";

import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { ActionButton } from "@mcoc/ui/action-button";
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
  DialogTrigger,
} from "@mcoc/ui/dialog";
import { Input } from "@mcoc/ui/input";
import { useActionState, useState } from "react";

import { deleteAlliance, renameAlliance, type ActionState } from "./actions";

const initial: ActionState = { ok: false };

/** The alliance name, with a rename modal and a delete modal that asks for confirmation. */
export function AllianceHeader({
  allianceId,
  name,
  tag,
  memberCount,
  canEdit,
}: {
  allianceId: number;
  name: string;
  tag: string;
  memberCount: number;
  canEdit: boolean;
}) {
  const [renaming, setRenaming] = useState(false);
  const [renameState, rename, savingName] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await renameAlliance(previous, formData);
      if (result.ok) setRenaming(false);
      return result;
    },
    initial,
  );
  const renameShown = useFreshResult(renameState, renaming, initial);
  const [deleteState, remove, deleting] = useActionState(deleteAlliance, initial);

  return (
    <div className="flex items-center gap-2">
      <h2 className="heading text-fg min-w-0 flex-1 truncate text-[20px] font-bold">
        {tag ? `[${tag}] ` : ""}
        {name}
      </h2>
      {canEdit && (
        <>
          <Dialog open={renaming} onOpenChange={setRenaming}>
            <DialogTrigger asChild>
              <ActionButton
                action="edit"
                label="Rename"
                aria-label="Rename the alliance"
                variant="ghost"
                className="md:border-line md:bg-surface-2"
              />
            </DialogTrigger>
            <DialogContent keepFocusOnDialog className="md:w-[min(92vw,480px)]">
              <DialogForm action={rename}>
                <DialogHeader>
                  <DialogTitle>Rename the alliance</DialogTitle>
                  <DialogDescription>Change the name and the tag of {name}.</DialogDescription>
                </DialogHeader>
                <DialogBody>
                  <Input type="hidden" name="allianceId" value={allianceId} />
                  <label className="text-small text-fg-muted flex flex-col gap-1">
                    Tag
                    <input
                      name="tag"
                      required
                      defaultValue={tag}
                      maxLength={10}
                      className="border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none"
                    />
                  </label>
                  <label className="text-small text-fg-muted flex flex-col gap-1">
                    Alliance name
                    <input
                      name="name"
                      defaultValue={name}
                      required
                      maxLength={40}
                      className="border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none"
                    />
                  </label>
                </DialogBody>
                <DialogFooter
                  message={
                    !renameShown.ok &&
                    renameShown.message && (
                      <p role="alert" className="text-small text-danger">
                        {renameShown.message}
                      </p>
                    )
                  }
                >
                  <Button type="submit" variant="primary" loading={savingName}>
                    Save
                  </Button>
                  <DialogClose asChild>
                    <Button>Cancel</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogForm>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <ActionButton
                action="remove"
                label="Delete"
                aria-label="Delete the alliance"
                disabled={memberCount > 0}
                title={
                  memberCount > 0
                    ? "An alliance with members cannot be deleted, removed players included"
                    : "Delete the alliance"
                }
              />
            </DialogTrigger>
            <DialogContent className="md:w-[min(92vw,480px)]">
              <DialogForm action={remove}>
                <DialogHeader>
                  <DialogTitle>Delete {name}?</DialogTitle>
                </DialogHeader>
                <DialogBody>
                  <input type="hidden" name="allianceId" value={allianceId} />
                  <DialogDescription>
                    This permanently removes the alliance and anything planned for it, such as the
                    war plans. It cannot be undone.
                  </DialogDescription>
                </DialogBody>
                <DialogFooter
                  message={
                    deleteState.message && (
                      <p role="alert" className="text-small text-danger">
                        {deleteState.message}
                      </p>
                    )
                  }
                >
                  <Button type="submit" variant="danger" loading={deleting}>
                    Delete the alliance
                  </Button>
                  <DialogClose asChild>
                    <Button>Cancel</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogForm>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
