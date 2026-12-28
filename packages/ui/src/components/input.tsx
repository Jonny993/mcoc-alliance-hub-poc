import { Search } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { DateInput } from "./date-input";
import { fieldBase, fieldClassName, type FieldSize } from "./field-class";

export { fieldClassName, type FieldSize };
export { NativeSelect } from "./native-select";

/**
 * iOS draws a time field its own way, with a width of its own that ignores the layout.
 * `appearance-none` gives it the look and size of the other fields.
 */
const timeClassName =
  "block appearance-none py-0 [&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:text-left [&::-webkit-date-and-time-value]:leading-[2.625rem]";

/** Single-line text field. Always give it a label (visible, `aria-label` or `aria-labelledby`). */
export function Input({
  className,
  type = "text",
  size = "md",
  ...props
}: Omit<ComponentProps<"input">, "size"> & { size?: FieldSize }) {
  if (type === "number") {
    return <NumberInput size={size} className={className} {...props} />;
  }
  if (type === "date") {
    return <DateInput className={cn(fieldClassName(size), className)} {...props} />;
  }
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(fieldClassName(size), type === "time" && timeClassName, className)}
      {...props}
    />
  );
}

/**
 * A number field that tidies what is typed: leading zeros go as you type ("011" becomes 11), and
 * a value above `max` or below `min` is brought back into range when you leave the field, not
 * while typing, so a number can still be typed from its first digits.
 */
function NumberInput({
  className,
  size,
  onInput,
  onBlur,
  ...props
}: Omit<ComponentProps<"input">, "size" | "type"> & { size: FieldSize }) {
  const max = props.max === undefined ? undefined : Number(props.max);
  const min = props.min === undefined ? undefined : Number(props.min);
  return (
    <input
      data-slot="input"
      type="number"
      inputMode="numeric"
      className={cn(fieldClassName(size), className)}
      onInput={(event) => {
        const field = event.currentTarget;
        if (/^-?0\d/.test(field.value)) field.value = field.value.replace(/^(-?)0+(?=\d)/, "$1");
        onInput?.(event);
      }}
      onBlur={(event) => {
        const field = event.currentTarget;
        const value = Number(field.value);
        if (field.value !== "" && !Number.isNaN(value)) {
          const clamped = Math.min(max ?? value, Math.max(min ?? value, value));
          if (clamped !== value) {
            field.value = String(clamped);
            // The value changed here, so a controlled field must hear of it.
            field.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }
        onBlur?.(event);
      }}
      {...props}
    />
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
