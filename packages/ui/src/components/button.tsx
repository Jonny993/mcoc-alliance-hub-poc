import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { Spinner } from "./loader";

/**
 * Actions. Primary (accent fill) at most once per view, for what the screen is for.
 * Secondary is the default; ghost for low-weight inline actions; danger only for removal.
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border font-sans whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        primary: "border-accent bg-accent font-semibold text-on-accent hover:brightness-110",
        secondary: "border-line bg-surface-2 font-medium text-fg hover:border-accent-ink",
        ghost: "border-transparent bg-transparent font-medium text-accent-ink hover:bg-accent-soft",
        danger: "border-line bg-transparent font-medium text-danger hover:border-danger",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-10 px-4 text-control",
        lg: "h-12 px-5 text-[15px]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Render the child element (for example a link) with the button styles instead of a `<button>`. */
  asChild?: boolean;
  /** Busy: shows a spinner before the label and blocks clicks. Not with `asChild`. */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  type,
  children,
  disabled,
  ...props
}: ButtonProps) {
  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      data-slot="button"
      type={type ?? "button"}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size={16} label="Loading" current /> : null}
      {children}
    </button>
  );
}
