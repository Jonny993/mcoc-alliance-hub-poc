"use client";

import { Calendar } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { isTouch } from "../lib/focus-field";

/**
 * The browser's date field with a calendar icon on every device: iOS draws none. Use it through
 * `<Input type="date">`.
 */
export function DateInput({ className, onChange, ...props }: ComponentProps<"input">) {
  return (
    <span data-slot="date-input" className="relative block w-full min-w-0">
      <input
        data-slot="input"
        {...props}
        type="date"
        // `appearance-none` lets the field shrink: iOS gives it a width of its own otherwise.
        className={cn(
          "inline-flex appearance-none items-center py-0 pr-10 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-3 [&::-webkit-calendar-picker-indicator]:size-5 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:text-left [&::-webkit-date-and-time-value]:leading-[2.625rem]",
          className,
        )}
        onChange={(event) => {
          onChange?.(event);
          // "Reset" in the phone's calendar empties the field and leaves the calendar open.
          if (event.currentTarget.value === "" && isTouch()) event.currentTarget.blur();
        }}
      />
      <Calendar
        aria-hidden
        className="text-fg-muted pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2"
      />
    </span>
  );
}
