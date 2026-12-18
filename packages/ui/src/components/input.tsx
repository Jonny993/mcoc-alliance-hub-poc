import { Search } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

const fieldClassName =
  "h-11 w-full min-w-0 rounded-card border border-line bg-surface px-3.5 text-body text-fg placeholder:text-fg-muted outline-none focus-visible:border-accent-ink aria-invalid:border-danger disabled:pointer-events-none disabled:opacity-45";

/** Single-line text field. Always give it a label (visible, `aria-label` or `aria-labelledby`). */
export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input data-slot="input" type={type} className={cn(fieldClassName, className)} {...props} />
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
