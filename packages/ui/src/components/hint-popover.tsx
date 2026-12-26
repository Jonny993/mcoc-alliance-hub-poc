"use client";

import { useState, type ReactNode } from "react";

import { cn } from "../lib/cn";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface HintPopoverProps {
  /** Accessible name of the trigger. */
  label: string;
  /** What shows in the card. */
  content: ReactNode;
  /** What you hover or tap. */
  children: ReactNode;
  /** Classes of the trigger button. */
  className?: string | undefined;
  /** Classes of the card. */
  contentClassName?: string | undefined;
}

/**
 * A card that shows on hover or keyboard focus, and stays open after a click or tap (a second
 * click, Escape or a click elsewhere closes it): phones have no hover. The base of every
 * "tap to see more" hint, such as the champion cards of the war plan and the relic icons.
 */
export function HintPopover({
  label,
  content,
  children,
  className,
  contentClassName,
}: HintPopoverProps) {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  return (
    <Popover
      open={hover || pinned}
      onOpenChange={(open) => {
        if (!open) {
          setHover(false);
          setPinned(false);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="hint-popover"
          aria-label={label}
          onPointerEnter={(event) => event.pointerType === "mouse" && setHover(true)}
          onPointerLeave={() => setHover(false)}
          onFocus={(event) => event.currentTarget.matches(":focus-visible") && setHover(true)}
          onBlur={() => setHover(false)}
          onClick={(event) => {
            // Our own toggle: Radix would close the card a hover has already opened.
            event.preventDefault();
            if (pinned) {
              setPinned(false);
              setHover(false);
            } else {
              setPinned(true);
            }
          }}
          className={cn(
            "focus-visible:outline-accent-ink cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2",
            className,
          )}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={contentClassName}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        {content}
      </PopoverContent>
    </Popover>
  );
}
