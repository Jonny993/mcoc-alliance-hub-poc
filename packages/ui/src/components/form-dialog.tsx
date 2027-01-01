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
  const [missing, setMissing] = useState<string | null>(null);

  const requestClose = () => (dirty ? setAsking(true) : onClose());

  return (
    <>
      <Dialog open onOpenChange={(next) => !next && requestClose()}>
        <DialogContent className="md:w-[min(92vw,520px)]">
          <DialogForm
            noValidate
            onChange={(event) => {
              setDirty(true);
              const field = event.target as HTMLElement;
              if (field.getAttribute("aria-invalid")) {
                field.removeAttribute("aria-invalid");
                setMissing(null);
              }
            }}
            onSubmit={(event) => {
              const invalid = firstInvalid(event.currentTarget);
              if (!invalid) {
                setMissing(null);
                onSubmit(event);
                return;
              }
              // Our own message instead of the browser's bubble.
              event.preventDefault();
              invalid.setAttribute("aria-invalid", "true");
              setMissing(fieldName(invalid));
              invalid.focus();
            }}
          >
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            <DialogBody>{children}</DialogBody>
            <DialogFooter
              message={
                missing !== null ? (
                  <p role="alert" className="text-small text-danger">
                    {missing ? `Fill in “${missing}”.` : "Fill in the highlighted field."}
                  </p>
                ) : (
                  feedback
                )
              }
            >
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

/** The first field the browser would refuse, so the dialog can say so in its own style. */
function firstInvalid(form: HTMLFormElement): HTMLElement | null {
  for (const element of Array.from(form.elements)) {
    if (
      (element instanceof HTMLInputElement ||
        element instanceof HTMLSelectElement ||
        element instanceof HTMLTextAreaElement) &&
      !element.checkValidity()
    ) {
      return element;
    }
  }
  return null;
}

/** The label of a field: its own `aria-label`, or the caption of the label around it. */
function fieldName(field: HTMLElement): string {
  const own = field.getAttribute("aria-label");
  if (own) return own;
  const text = Array.from(field.closest("label")?.childNodes ?? [])
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join("");
  return text.replace(/\(optional\)/i, "").trim();
}
