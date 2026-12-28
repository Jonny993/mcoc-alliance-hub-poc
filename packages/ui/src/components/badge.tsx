import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/** One or two words beside a name: role (outline), battlegroup (neutral), planner (accent), a problem such as "Disabled" (danger). A small icon (size 12) may come before the words. Never a button. */
export const badgeVariants = cva(
  "inline-flex h-5 items-center gap-1 rounded-sm px-[7px] text-[11px] leading-none font-semibold whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-surface-2 text-fg",
        outline: "border border-accent-ink text-accent-ink",
        accent: "bg-accent-soft text-accent-ink",
        danger: "border border-danger text-danger",
        /** A problem that needs somebody to act: a solid chip that stands out in a list. */
        alert: "bg-danger text-bg",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface BadgeProps extends ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ tone }), className)} {...props} />;
}

/** The war context: "Off season" or "Season". There is no "Prep" label. */
export function SeasonBadge({
  inSeason = false,
  className,
}: {
  inSeason?: boolean;
  className?: string;
}) {
  return (
    <span
      data-slot="season-badge"
      className={cn(
        "rounded-pill bg-accent-soft text-accent-ink inline-flex h-[22px] items-center px-[9px] text-[10px] font-bold tracking-[0.06em] uppercase",
        className,
      )}
    >
      {inSeason ? "Season" : "Off season"}
    </span>
  );
}

export interface CountBadgeProps extends Omit<ComponentProps<"span">, "children"> {
  /** Nothing is shown for 0; more than 99 reads "99+". */
  count: number;
  /** What is counted, for screen readers: "waiting to be linked". */
  label: string;
}

/** How many things need attention, on a menu entry or on the corner of an icon button. */
export function CountBadge({ count, label, className, ...props }: CountBadgeProps) {
  if (count <= 0) return null;
  return (
    <span
      data-slot="count-badge"
      className={cn(
        "rounded-pill bg-accent text-on-accent inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center px-1 text-[11px] leading-none font-bold tabular-nums",
        className,
      )}
      {...props}
    >
      <span aria-hidden>{count > 99 ? "99+" : count}</span>
      <span className="sr-only">
        , {count} {label}
      </span>
    </span>
  );
}
