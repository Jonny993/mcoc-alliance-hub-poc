"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/** Modal dialog (Radix): focus trap, Escape to close, scroll lock, labelled by its title. */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/**
 * Full-screen sheet on phone, centred panel from the tablet breakpoint up.
 * Put a DialogTitle inside; DialogDescription is optional.
 */
export function DialogContent({
  className,
  children,
  closeLabel = "Close",
  keepFocusOnDialog = false,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  closeLabel?: string;
  /**
   * Do not move focus to the first field when the dialog opens: on a phone that opens the keyboard
   * (or a picker) straight away. Focus stays on the dialog itself, so keyboard users lose nothing.
   * Use it where the user rarely types first (editing, a confirmation, a choice with defaults).
   */
  keepFocusOnDialog?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="bg-bg/80 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-40 backdrop-blur-sm"
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "border-line bg-surface text-fg fixed inset-0 z-50 flex flex-col overflow-hidden shadow-2xl outline-none",
          "md:rounded-card md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[min(88dvh,900px)] md:w-[min(92vw,960px)] md:-translate-x-1/2 md:-translate-y-1/2 md:border",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 md:data-[state=open]:zoom-in-95 md:data-[state=open]:slide-in-from-bottom-0",
          className,
        )}
        onOpenAutoFocus={
          keepFocusOnDialog
            ? (event) => {
                event.preventDefault();
                (event.currentTarget as HTMLElement).focus({ preventScroll: true });
              }
            : undefined
        }
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="rounded-pill text-fg-muted hover:bg-surface-2 hover:text-fg absolute top-3 right-3 inline-flex size-10 items-center justify-center"
        >
          <X aria-hidden className="size-5" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("heading text-fg text-[22px] leading-7 font-bold", className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-small text-fg-muted", className)}
      {...props}
    />
  );
}
