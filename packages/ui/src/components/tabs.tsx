"use client";

import { Tabs as TabsPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";

/** Tabs (Radix): arrow keys move between tabs, the panel is labelled by its tab. */
export const Tabs = TabsPrimitive.Root;
export const TabsContent = TabsPrimitive.Content;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn("border-line no-scrollbar flex gap-1 overflow-x-auto border-b", className)}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "text-control text-fg-muted hover:text-fg data-[state=active]:text-accent-ink data-[state=active]:border-accent-ink focus-visible:outline-accent-ink -mb-px inline-flex h-11 shrink-0 cursor-pointer items-center border-b-2 border-transparent px-4 whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:pointer-events-none disabled:opacity-45",
        className,
      )}
      {...props}
    />
  );
}

export interface SegmentedItem {
  value: string;
  label: ReactNode;
  /** Small second line, for example a fill "50/50". */
  hint?: ReactNode;
}

export interface SegmentedControlProps {
  items: SegmentedItem[];
  value: string;
  onValueChange?: (value: string) => void;
  /** Accessible name of the control, for example "Battlegroup". */
  label: string;
  /** Size to the content instead of equal-width items. */
  fit?: boolean;
  className?: string;
}

/**
 * Switches between sibling views of one thing (2–4 items). The selected item takes the accent
 * fill: one per control. Pair it with `TabsContent` inside a `Tabs` when it controls panels.
 */
export function SegmentedControl({
  items,
  value,
  onValueChange,
  label,
  fit = false,
  className,
}: SegmentedControlProps) {
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange}>
      <TabsPrimitive.List
        aria-label={label}
        data-slot="segmented-control"
        className={cn(
          "rounded-card border-line bg-surface grid grid-flow-col gap-1 border p-1",
          fit ? "inline-grid auto-cols-auto" : "auto-cols-fr",
          className,
        )}
      >
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            value={item.value}
            className="data-[state=active]:bg-accent data-[state=active]:text-on-accent text-fg focus-visible:outline-accent-ink flex min-h-10 cursor-pointer flex-col items-center justify-center rounded-md px-4 py-1.5 text-[15px] leading-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 [&[data-state=active]>small]:text-inherit [&[data-state=active]>small]:opacity-80"
          >
            {item.label}
            {item.hint != null && (
              <small className="text-fg-muted text-[11px] font-medium">{item.hint}</small>
            )}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
