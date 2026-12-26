"use client";

import type { ReactNode } from "react";

import { Button } from "./button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";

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
  /** "primary" for a step that removes nothing, such as reopening. */
  tone?: "danger" | "primary";
}

/** Asks before a step: a button to go ahead (red when something is lost) and one to go back. */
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
  tone = "danger",
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(92vw,440px)]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <DialogDescription>{description}</DialogDescription>
        </DialogBody>
        <DialogFooter>
          <Button
            variant={tone}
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
