import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import type { ChampionClass } from "./champion-card";
import { ClassIcon } from "./class-icon";

export const chipClassName =
  "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-pill border border-line bg-surface-2 px-3.5 text-control whitespace-nowrap text-fg hover:border-accent-ink aria-pressed:border-accent-ink aria-pressed:bg-accent-soft aria-pressed:text-accent-ink aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft aria-[current=true]:text-accent-ink";

/* While a ChipPending is inside: the state the chip is about to take, pulsing until it has it. */
const chipPendingClassName = cn(
  "has-data-pending:motion-safe:animate-pulse",
  "has-data-[pending=on]:border-accent-ink has-data-[pending=on]:bg-accent-soft has-data-[pending=on]:text-accent-ink",
  "aria-[current=true]:has-data-[pending=off]:border-line aria-[current=true]:has-data-[pending=off]:bg-surface-2 aria-[current=true]:has-data-[pending=off]:text-fg",
);

/**
 * Put inside a chip whose filter is being applied: the chip shows at once that it was tapped,
 * without changing size. `selected` is the state it is going to.
 */
export function ChipPending({ selected }: { selected: boolean }) {
  return (
    <span role="status" data-pending={selected ? "on" : "off"} className="sr-only">
      Loading
    </span>
  );
}

/** The original class icon shown before a class name in a chip. */
export function ChipDot({ championClass }: { championClass: ChampionClass }) {
  return (
    <ClassIcon
      championClass={championClass}
      size={9}
      data-slot="chip-dot"
      className="rounded-[3px]"
    />
  );
}

/** A count after the chip label, muted unless the chip is selected. */
export function ChipCount({
  children,
  hideOnPhone = false,
}: {
  children: React.ReactNode;
  /** Leave the count out below 768px, where the rows are tight. */
  hideOnPhone?: boolean;
}) {
  return (
    <span
      className={cn(
        "text-fg-muted text-small [[aria-current=true]_&]:text-inherit [[aria-pressed=true]_&]:text-inherit",
        hideOnPhone && "max-md:hidden",
      )}
    >
      {children}
    </span>
  );
}

/** md is the default chip; sm is a compact one for a card header; icon is a square holding one icon. */
const chipSizeClassNames = {
  md: "",
  // The pseudo-element makes the tap area taller than the chip.
  sm: "relative h-7 px-2.5 text-caption tabular-nums after:absolute after:inset-x-0 after:-inset-y-1.5",
  icon: "size-10 justify-center rounded-md px-0",
} as const;

export interface ChipProps extends ComponentProps<"button"> {
  /** Size of the chip. */
  size?: keyof typeof chipSizeClassNames;
  /** Toggle state (sets aria-pressed). Ignored with asChild: mark the child with aria-current instead. */
  selected?: boolean;
  /**
   * Render the single child (for example a link that applies a filter) with the chip styles.
   * Put the label, ChipDot and ChipCount inside the child.
   */
  asChild?: boolean;
}

/** Filter toggle in a row of chips. Selected: accent-soft fill, accent-ink border and label. */
export function Chip({
  selected = false,
  asChild = false,
  size = "md",
  className,
  type,
  ...props
}: ChipProps) {
  if (asChild)
    return (
      <Slot.Root
        data-slot="chip"
        className={cn(chipClassName, chipSizeClassNames[size], chipPendingClassName, className)}
        {...props}
      />
    );
  return (
    <button
      type={type ?? "button"}
      data-slot="chip"
      aria-pressed={selected}
      className={cn(
        chipClassName,
        chipSizeClassNames[size],
        chipPendingClassName,
        "disabled:cursor-default disabled:opacity-45",
        className,
      )}
      {...props}
    />
  );
}
