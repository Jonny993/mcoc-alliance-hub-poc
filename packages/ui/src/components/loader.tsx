import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { Logo, type LogoVariant } from "./logo";

export interface LoaderProps extends Omit<ComponentProps<"div">, "children"> {
  /** Which logo animates. */
  variant?: LogoVariant;
  /** Text under the logo, with three animated dots. */
  label?: string;
  size?: number;
  /** Cover the whole viewport (first load). By default it fills the space it is placed in. */
  fullscreen?: boolean;
}

/** The animated logo with a still caption: the loader of a whole page or of the app. */
export function Loader({
  variant = "hub",
  label = "Loading",
  size = 72,
  fullscreen = false,
  className,
  ...props
}: LoaderProps) {
  return (
    <div
      data-slot="loader"
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-4",
        fullscreen ? "bg-bg fixed inset-0 z-50" : "min-h-[calc(100dvh-12rem)] w-full pb-[8vh]",
        className,
      )}
      {...props}
    >
      <Logo variant={variant} size={size} animated />
      <p className="text-caption text-fg-muted font-semibold tracking-[0.2em] uppercase">
        {label}
        <span aria-hidden className="loader-dots" />
      </p>
    </div>
  );
}

export interface SpinnerProps extends Omit<ComponentProps<"span">, "children"> {
  size?: number;
  /** Accessible name. */
  label?: string;
  /** Draw in the text colour (for use inside a filled button) instead of the accent. */
  current?: boolean;
}

/** A small ring that turns, for a busy button, a card or one component. Uses the accent. */
export function Spinner({
  size = 18,
  label = "Loading",
  current = false,
  className,
  ...props
}: SpinnerProps) {
  return (
    <span
      data-slot="spinner"
      role="status"
      className={cn("inline-flex shrink-0", className)}
      {...props}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        className="animate-spin"
      >
        <circle
          cx={12}
          cy={12}
          r={9}
          stroke={current ? "currentColor" : "var(--line)"}
          strokeOpacity={current ? 0.3 : 1}
          strokeWidth={3}
        />
        <path
          d="M12 3 A9 9 0 0 1 21 12"
          stroke={current ? "currentColor" : "var(--accent)"}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** A grey placeholder shaped like the content that is coming. Decorative. */
export function Skeleton({ className, ...props }: Omit<ComponentProps<"div">, "children">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("bg-surface-2 animate-pulse rounded-md", className)}
      {...props}
    />
  );
}
