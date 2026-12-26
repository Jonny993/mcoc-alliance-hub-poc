"use client";

import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { useHydrated } from "../lib/use-hydrated";
import { fieldClassName, type FieldSize } from "./field-class";

/**
 * The browser's own `select`: it works inside forms (FormData) without JavaScript. Use the Radix
 * `Select` for compact pickers that are not part of a form.
 *
 * With an `onChange` it stays disabled until the page is ready: a choice made earlier would stay
 * on screen without the app ever hearing of it.
 */
export function NativeSelect({
  className,
  size = "md",
  disabled,
  ...props
}: Omit<ComponentProps<"select">, "size"> & { size?: FieldSize }) {
  const hydrated = useHydrated();
  // Without its own appearance the select looks like the other fields in every browser; the
  // wrapper takes the layout classes and draws the arrow.
  return (
    <span
      data-slot="native-select-field"
      className={cn("relative block w-full min-w-0", className)}
    >
      <select
        data-slot="native-select"
        className={cn(fieldClassName(size), "appearance-none pr-10")}
        disabled={disabled || (props.onChange !== undefined && !hydrated)}
        {...props}
      />
      <ChevronDown
        aria-hidden
        className="text-fg-muted pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </span>
  );
}
