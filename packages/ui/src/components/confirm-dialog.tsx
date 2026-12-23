"use client";

import type { ReactNode } from "react";

import { Button } from "./button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./dialog";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  /** The button that goes ahead, for example "Remove" (an icon may come before the text). */
  confirmLabel: ReactNode;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Set to false to keep it open, with `pending`, until the caller closes it when done. */
  closeOnConfirm?: boolean;
  pending?: boolean;
}

/** Asks before something is discarded or deleted: a red button to go ahead and one to go back. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  closeOnConfirm = true,
  pending = false,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(92vw,440px)]">
        <div className="flex flex-col gap-4 p-5">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <div className="flex gap-2">
            <Button
              variant="danger"
              loading={pending}
              onClick={() => {
                if (closeOnConfirm) onOpenChange(false);
                onConfirm();
              }}
            >
              {confirmLabel}
            </Button>
            <DialogClose asChild>
              <Button>{cancelLabel}</Button>
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
