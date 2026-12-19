"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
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
            className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5"
          >
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
            {children}
            {feedback}
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={pending}>
                {submitLabel}
              </Button>
              <Button type="button" onClick={requestClose}>
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Discard your changes?</DialogTitle>
            <DialogDescription>What you typed has not been saved.</DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                onClick={() => {
                  setAsking(false);
                  onClose();
                }}
              >
                Discard
              </Button>
              <DialogClose asChild>
                <Button>Keep editing</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
