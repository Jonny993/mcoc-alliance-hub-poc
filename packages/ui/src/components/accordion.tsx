"use client";

import { ChevronDown } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";

/**
 * Stack of collapsible cards (Radix): arrow keys move between the headers. Use `type="multiple"`
 * with a `defaultValue` listing every item to start with all of them open.
 */
export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({
  className,
  ...props
}: ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("rounded-card border-line bg-surface-2/40 overflow-hidden border", className)}
      {...props}
    />
  );
}

const triggerClass =
  "text-small text-fg focus-visible:outline-accent-ink group flex min-h-11 cursor-pointer items-center gap-3 text-left font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2";
const chevronClass =
  "text-fg-muted size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180";

/**
 * The header of an item. With `action` (a button or link, such as "Show me") the action sits
 * before the arrow and works whether the item is open or closed; the arrow beside it still opens.
 */
export function AccordionTrigger({
  className,
  children,
  action,
  ...props
}: ComponentProps<typeof AccordionPrimitive.Trigger> & { action?: ReactNode }) {
  return (
    <AccordionPrimitive.Header className="flex items-center">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          triggerClass,
          "flex-1 justify-between py-2.5 pl-4",
          action ? "pr-2" : "pr-4",
          className,
        )}
        {...props}
      >
        {children}
        {!action && <ChevronDown aria-hidden className={chevronClass} />}
      </AccordionPrimitive.Trigger>
      {action && (
        <>
          <div className="shrink-0 py-1">{action}</div>
          {/* The same toggle again for the pointer: the first button is the one read aloud. */}
          <AccordionPrimitive.Trigger
            aria-hidden
            tabIndex={-1}
            className={cn(triggerClass, "self-stretch px-4")}
          >
            <ChevronDown aria-hidden className={chevronClass} />
          </AccordionPrimitive.Trigger>
        </>
      )}
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({
  className,
  children,
  ...props
}: ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      className="data-[state=closed]:animate-out data-[state=open]:animate-in overflow-hidden"
      {...props}
    >
      <div className={cn("text-small text-fg-muted border-line border-t px-4 py-3", className)}>
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}
