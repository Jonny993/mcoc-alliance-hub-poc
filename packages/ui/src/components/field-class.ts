import { cn } from "../lib/cn";

export const fieldBase =
  "w-full min-w-0 rounded-card border border-line bg-surface text-fg placeholder:text-fg-muted outline-none focus-visible:border-accent-ink aria-invalid:border-danger disabled:pointer-events-none disabled:opacity-45";

export type FieldSize = "md" | "sm";

/** Shared look of text fields, native selects and text areas. `sm` is for dense tables. */
export const fieldClassName = (size: FieldSize = "md") =>
  cn(fieldBase, size === "sm" ? "h-9 px-2 text-small" : "h-11 px-3.5 text-body");
