"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ComponentProps, type CSSProperties, type ReactNode } from "react";

import { cn } from "../lib/cn";
import { focusOnOpen, focusTappedField } from "../lib/focus-field";
import { useFrozenPage, useVisibleArea } from "../lib/use-panel-viewport";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "./sheet";

export interface PanelProps {
  /** Escape, the X or a tap outside. Ask here before losing unsaved input. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * Working panel: full screen on phone, on the right edge from the tablet breakpoint up. It always
 * fits the visible part of the screen (notch, on-screen keyboard) and freezes the page behind it.
 * Mount it to open it. Inside: `PanelHeader`, anything that must not scroll, `PanelBody`,
 * `PanelFooter`.
 *
 * Focus goes to the `ChampionSearch` with `autoFocus`; without one it stays on the panel, so a phone does not
 * open the keyboard.
 */
export function Panel({ onClose, children }: PanelProps) {
  const area = useVisibleArea();
  const content = useRef<HTMLDivElement>(null);
  const height = area?.height;
  // The keyboard has just taken its room: keep the field in sight, a search with room for results.
  useEffect(() => {
    const field = document.activeElement;
    if (height === undefined || !field || !content.current?.contains(field)) return;
    if (!field.matches("input, textarea")) return;
    const search = field.closest("[data-slot=champion-search]");
    if (search) search.scrollIntoView({ block: "start" });
    else field.scrollIntoView({ block: "nearest" });
  }, [height]);
  if (!useFrozenPage()) return null;
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        ref={content}
        side="right"
        onMouseDown={focusTappedField}
        showClose={false}
        aria-describedby={undefined}
        // On touch screens it fades in where it stays. Sliding in would focus a field that is still
        // off screen, and iOS moves the page to reach it.
        className="pointer-coarse:data-[state=open]:fade-in-0 w-full gap-2 overscroll-none p-0 md:w-[480px] pointer-coarse:data-[state=open]:[--tw-enter-translate-x:0]"
        style={
          area
            ? ({
                top: area.top,
                bottom: "auto",
                height: area.height,
                // The keyboard covers the home indicator: no room is kept for it.
                "--panel-bottom-inset": "0px",
              } as CSSProperties)
            : undefined
        }
        onOpenAutoFocus={focusOnOpen}
      >
        {children}
      </SheetContent>
    </Sheet>
  );
}

/** Title and close button, clear of the notch. `aside` is for a short count next to the X. */
export function PanelHeader({ title, aside }: { title: ReactNode; aside?: ReactNode }) {
  return (
    <div
      data-slot="panel-header"
      className="flex shrink-0 items-center gap-3 pt-[calc(env(safe-area-inset-top)+1.25rem)] pr-2 pl-4"
    >
      <SheetTitle className="min-w-0 flex-1 truncate pr-0">{title}</SheetTitle>
      {aside !== undefined && (
        <span
          className="text-small text-fg-muted inline-flex items-center gap-3 tabular-nums"
          aria-live="polite"
        >
          {aside}
        </span>
      )}
      <SheetClose
        aria-label="Close"
        className="rounded-pill text-fg-muted hover:bg-surface-2 hover:text-fg inline-flex size-11 shrink-0 cursor-pointer items-center justify-center"
      >
        <X aria-hidden className="size-5" />
      </SheetClose>
    </div>
  );
}

/** The only part of the panel that scrolls. */
export function PanelBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="panel-body"
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 pb-4 *:shrink-0 last:pb-[max(1rem,var(--panel-bottom-inset,env(safe-area-inset-bottom)))]",
        className,
      )}
      {...props}
    />
  );
}

/** Actions, always in sight at the bottom. `message` (an error) shows right above them. */
export function PanelFooter({ message, children }: { message?: ReactNode; children: ReactNode }) {
  return (
    <div
      data-slot="panel-footer"
      className="border-line flex shrink-0 flex-col gap-2 border-t px-4 pt-3 pb-[max(0.75rem,var(--panel-bottom-inset,env(safe-area-inset-bottom)))]"
    >
      {message}
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
