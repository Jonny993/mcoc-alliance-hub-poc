import { ChevronDown, Search } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { DateInput } from "./date-input";

const fieldBase =
  "w-full min-w-0 rounded-card border border-line bg-surface text-fg placeholder:text-fg-muted outline-none focus-visible:border-accent-ink aria-invalid:border-danger disabled:pointer-events-none disabled:opacity-45";

export type FieldSize = "md" | "sm";

/** Shared look of text fields, native selects and text areas. `sm` is for dense tables. */
export const fieldClassName = (size: FieldSize = "md") =>
  cn(fieldBase, size === "sm" ? "h-9 px-2 text-small" : "h-11 px-3.5 text-body");

/** Single-line text field. Always give it a label (visible, `aria-label` or `aria-labelledby`). */
export function Input({
  className,
  type = "text",
  size = "md",
  ...props
}: Omit<ComponentProps<"input">, "size"> & { size?: FieldSize }) {
  if (type === "date") {
    return <DateInput className={cn(fieldClassName(size), className)} {...props} />;
  }
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(fieldClassName(size), className)}
      {...props}
    />
  );
}

/**
 * The browser's own `select`: it works inside forms (FormData) without JavaScript. Use the Radix
 * `Select` for compact pickers that are not part of a form.
 */
export function NativeSelect({
  className,
  size = "md",
  ...props
}: Omit<ComponentProps<"select">, "size"> & { size?: FieldSize }) {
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
        {...props}
      />
      <ChevronDown
        aria-hidden
        className="text-fg-muted pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </span>
  );
}

/** Multi-line text field, same look as `Input`. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldBase, "text-body min-h-24 p-3.5", className)}
      {...props}
    />
  );
}

export interface SearchFieldProps extends Omit<ComponentProps<"input">, "type"> {
  /** What is searched, for example "Search in roster". Used as placeholder and accessible name. */
  placeholder: string;
}

/** Search within the current list. Full width on phone and tablet. */
export function SearchField({
  className,
  placeholder,
  "aria-label": ariaLabel,
  ...props
}: SearchFieldProps) {
  return (
    <div
      data-slot="search-field"
      className={cn(
        "rounded-card border-line bg-surface text-fg-muted focus-within:border-accent-ink flex h-11 items-center gap-2.5 border px-3.5",
        className,
      )}
    >
      <Search aria-hidden className="size-[18px] shrink-0" />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className="text-body text-fg placeholder:text-fg-muted min-w-0 flex-1 bg-transparent outline-none"
        {...props}
      />
    </div>
  );
}
