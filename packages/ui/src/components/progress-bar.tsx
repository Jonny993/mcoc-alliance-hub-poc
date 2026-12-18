import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { classColor, type ChampionClass } from "./champion-card";

export interface ProgressBarProps extends Omit<ComponentProps<"div">, "children"> {
  value: number;
  max?: number;
  /** Accessible name; the bar is always shown next to the number it represents. */
  label: string;
  /** Fill in a class colour instead of the accent. */
  championClass?: ChampionClass | undefined;
  /** Thicker bar, for class distribution rows. */
  thick?: boolean;
}

/** A share or fill, for example a battlegroup (10/10). Accent by default. */
export function ProgressBar({
  value,
  max = 100,
  label,
  championClass,
  thick = false,
  className,
  ...props
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.min(1, Math.max(0, value / safeMax));
  return (
    <div
      data-slot="progress-bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.min(safeMax, Math.max(0, value))}
      className={cn(
        "rounded-pill bg-surface-2 overflow-hidden",
        thick ? "h-2.5" : "h-1.5",
        className,
      )}
      {...props}
    >
      <span
        className="rounded-pill block h-full"
        style={{
          width: `${ratio * 100}%`,
          background: championClass ? classColor(championClass) : "var(--accent)",
        }}
      />
    </div>
  );
}
