"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/** Panel that slides in from an edge (Radix Dialog): focus trap, Escape to close, scroll lock. */
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const sheetVariants = cva(
  "border-line bg-surface text-fg fixed z-50 flex flex-col gap-3 shadow-2xl outline-none data-[state=open]:animate-in data-[state=closed]:animate-out",
  {
    variants: {
      side: {
        bottom:
          "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-card border-t pb-[max(1rem,env(safe-area-inset-bottom))] data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom md:inset-x-auto md:bottom-auto md:top-0 md:right-0 md:h-dvh md:max-h-none md:w-[420px] md:rounded-none md:border-t-0 md:border-l md:pb-4 md:data-[state=open]:slide-in-from-right md:data-[state=closed]:slide-out-to-right",
        right:
          "inset-y-0 right-0 h-dvh w-[min(100vw,420px)] border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
        left: "inset-y-0 left-0 h-dvh w-[min(100vw,420px)] border-r data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
      },
    },
    defaultVariants: { side: "bottom" },
  },
);

export interface SheetContentProps
  extends ComponentProps<typeof DialogPrimitive.Content>, VariantProps<typeof sheetVariants> {
  closeLabel?: string;
  /** Set to false when the content draws its own close button (a `SheetClose`). */
  showClose?: boolean;
}

/**
 * `bottom` (default) is a bottom sheet on phone and a right-hand panel from the tablet
 * breakpoint up; `right` and `left` are side panels at every size. Put a SheetTitle inside.
 */
export function SheetContent({
  side,
  className,
  children,
  closeLabel = "Close",
  showClose = true,
  ...props
}: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="sheet-overlay"
        className="bg-bg/80 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-40 backdrop-blur-sm"
      />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        data-side={side ?? "bottom"}
        className={cn(sheetVariants({ side }), "p-4", className)}
        {...props}
      >
        {children}
        {showClose && (
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className="rounded-pill text-fg-muted hover:bg-surface-2 hover:text-fg absolute top-3 right-3 inline-flex size-10 items-center justify-center"
          >
            <X aria-hidden className="size-5" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function SheetTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="sheet-title"
      className={cn("heading text-fg text-section-title pr-12 leading-6 font-bold", className)}
      {...props}
    />
  );
}

export function SheetDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-small text-fg-muted", className)}
      {...props}
    />
  );
}
