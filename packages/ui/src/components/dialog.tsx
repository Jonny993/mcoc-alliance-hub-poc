"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { createContext, useContext, useState } from "react";
import type { ComponentProps, CSSProperties } from "react";

import { cn } from "../lib/cn";
import { fieldName, firstInvalid, missingMessage } from "../lib/form-validation";
import { focusOnOpen, focusTappedField, isTouch } from "../lib/focus-field";
import { useKeepFieldInView, useVisibleArea } from "../lib/use-panel-viewport";
import { ActionBar } from "./action-bar";

/** Modal dialog (Radix): focus trap, Escape to close, scroll lock, labelled by its title. */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/**
 * Full-screen sheet on phone, centred panel from the tablet breakpoint up. It always fits above
 * the on-screen keyboard. Inside: `DialogHeader` (with a DialogTitle), `DialogBody`,
 * `DialogFooter`; wrap them in a `DialogForm` when they submit a form. Only the body scrolls, so
 * the title, the close button and the actions stay in sight.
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
   * Do not move focus to the first field when the dialog opens, with a mouse either. On touch
   * screens this is always so: focusing a field there opens the keyboard, or the list of a select,
   * straight away. Focus stays on the dialog itself, so keyboard users lose nothing. A field
   * marked `data-autofocus` still takes it: use it when typing is the obvious next step.
   */
  keepFocusOnDialog?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="bg-bg/80 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-40 backdrop-blur-sm"
      />
      <FittedContent
        data-slot="dialog-content"
        className={cn(
          "border-line bg-surface text-fg fixed inset-0 top-[var(--dialog-top,0px)] z-50 flex h-[var(--dialog-height,auto)] flex-col overflow-hidden shadow-2xl outline-none",
          "md:rounded-card md:inset-auto md:top-[calc(var(--dialog-top,0px)+var(--dialog-height,100dvh)/2)] md:left-1/2 md:h-auto md:max-h-[min(88dvh,900px,var(--dialog-height,100dvh))] md:w-[min(92vw,960px)] md:-translate-x-1/2 md:-translate-y-1/2 md:border",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 md:data-[state=open]:zoom-in-95 md:data-[state=open]:slide-in-from-bottom-0",
          className,
        )}
        onOpenAutoFocus={(event) => {
          if (keepFocusOnDialog || isTouch()) focusOnOpen(event);
        }}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="rounded-pill text-fg-muted hover:bg-surface-2 hover:text-fg absolute top-3 right-3 inline-flex size-10 items-center justify-center max-md:top-[calc(env(safe-area-inset-top)+0.75rem)]"
        >
          <X aria-hidden className="size-5" />
        </DialogPrimitive.Close>
      </FittedContent>
    </DialogPrimitive.Portal>
  );
}

/** Mounted only while the dialog is open, so a closed one does not follow the keyboard. */
function FittedContent({
  style,
  onMouseDown,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  const area = useVisibleArea();
  useKeepFieldInView(area?.height);
  return (
    <DialogPrimitive.Content
      {...props}
      style={
        area
          ? ({
              ...style,
              "--dialog-top": `${area.top}px`,
              "--dialog-height": `${area.height}px`,
              // The keyboard covers the home indicator: no room is kept for it.
              "--panel-bottom-inset": "0px",
            } as CSSProperties)
          : style
      }
      onMouseDown={(event) => {
        onMouseDown?.(event);
        if (!event.defaultPrevented) focusTappedField(event);
      }}
    />
  );
}

/** Title (and a short description), clear of the notch and of the close button. Never scrolls. */
export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex shrink-0 flex-col gap-4 p-5 pr-14 pb-4 max-md:pt-[calc(env(safe-area-inset-top)+1.25rem)]",
        className,
      )}
      {...props}
    />
  );
}

/** The only part of the dialog that scrolls. */
export function DialogBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pb-5",
        className,
      )}
      {...props}
    />
  );
}

/** The message of the form around a footer, when a required field was left empty. */
const MissingFieldContext = createContext<string | null>(null);

/**
 * The actions, always in sight at the bottom. `message` (an error) shows right above them; inside
 * a `DialogForm`, a missing required field shows its own message there instead.
 */
export function DialogFooter({ className, message, ...props }: ComponentProps<typeof ActionBar>) {
  const missing = useContext(MissingFieldContext);
  return (
    <ActionBar
      className={cn("mt-auto px-5", className)}
      message={
        missing !== null ? (
          <p role="alert" className="text-small text-danger">
            {missing}
          </p>
        ) : (
          message
        )
      }
      {...props}
    />
  );
}

/**
 * A form around `DialogHeader`, `DialogBody` and `DialogFooter`, so the buttons submit it. It
 * never shows the browser's own validation bubble: an empty required field turns red and the
 * footer names it.
 */
export function DialogForm({ className, onChange, onSubmit, ...props }: ComponentProps<"form">) {
  const [missing, setMissing] = useState<string | null>(null);

  return (
    <MissingFieldContext.Provider value={missing}>
      <form
        noValidate
        className={cn("flex min-h-0 flex-1 flex-col", className)}
        onChange={(event) => {
          onChange?.(event);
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
            onSubmit?.(event);
            return;
          }
          // Stops the form action too.
          event.preventDefault();
          invalid.setAttribute("aria-invalid", "true");
          setMissing(missingMessage(fieldName(invalid)));
          invalid.focus();
        }}
        {...props}
      />
    </MissingFieldContext.Provider>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("heading text-fg text-section-title leading-6 font-bold", className)}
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
