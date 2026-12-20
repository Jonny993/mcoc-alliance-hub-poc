"use client";

import { ChevronDown } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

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

export function AccordionTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "text-small text-fg focus-visible:outline-accent-ink group flex min-h-11 flex-1 cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDown
          aria-hidden
          className="text-fg-muted size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180"
        />
      </AccordionPrimitive.Trigger>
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
