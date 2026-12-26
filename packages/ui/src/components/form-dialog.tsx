"use client";

import { ActionBar } from "./action-bar";
import { Button } from "./button";
import { ConfirmDialog } from "./confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";
import { useState, type FormEvent, type ReactNode } from "react";

/**
 * A dialog with a form. Closing it after something was typed (Escape, the X, a click outside or
 * Cancel) asks before discarding; the parent closes it directly once the form is saved.
 */
export function FormDialog({ open, ...props }: FormDialogProps & { open: boolean }) {
  // The state lives in the inner component, so it starts clean every time the dialog opens.
  return open ? <OpenFormDialog {...props} /> : null;
}

interface FormDialogProps {
  onClose: () => void;
  title: string;
  description: string;
  submitLabel?: string;
  pending: boolean;
  feedback?: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}

function OpenFormDialog({
  onClose,
  title,
  description,
  submitLabel = "Save",
  pending,
  feedback,
  onSubmit,
  children,
}: FormDialogProps) {
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState(false);

  const requestClose = () => (dirty ? setAsking(true) : onClose());

  return (
    <>
      <Dialog open onOpenChange={(next) => !next && requestClose()}>
        <DialogContent className="md:w-[min(92vw,520px)]">
          <form
            onChange={() => setDirty(true)}
            onSubmit={onSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            {/* The title and the X stay put; only the fields scroll. */}
            <div className="flex shrink-0 flex-col gap-4 p-5 pr-14 pb-4">
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5">
              {children}
            </div>
            <ActionBar message={feedback} className="px-5">
              <Button type="submit" variant="primary" loading={pending}>
                {submitLabel}
              </Button>
              <Button type="button" onClick={requestClose}>
                Cancel
              </Button>
            </ActionBar>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard your changes?"
        description="What you typed has not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={onClose}
      />
    </>
  );
}
