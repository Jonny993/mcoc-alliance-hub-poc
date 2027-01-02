"use client";

import { Button } from "./button";
import { ConfirmDialog } from "./confirm-dialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
} from "./dialog";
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
  /** Another action on the thing edited, such as deleting it: at the far end of the buttons. */
  extraAction?: ReactNode;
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
  extraAction,
  children,
}: FormDialogProps) {
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState(false);

  const requestClose = () => (dirty ? setAsking(true) : onClose());

  return (
    <>
      <Dialog open onOpenChange={(next) => !next && requestClose()}>
        <DialogContent className="md:w-[min(92vw,520px)]">
          <DialogForm onChange={() => setDirty(true)} onSubmit={onSubmit}>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            <DialogBody>{children}</DialogBody>
            <DialogFooter message={feedback}>
              <Button type="submit" variant="primary" loading={pending}>
                {submitLabel}
              </Button>
              <Button type="button" onClick={requestClose}>
                Cancel
              </Button>
              {extraAction && <div className="ml-auto">{extraAction}</div>}
            </DialogFooter>
          </DialogForm>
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
