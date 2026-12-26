import type { ReactNode } from "react";

import { cn } from "../lib/cn";

/**
 * The actions of a panel or dialog, always in sight at the bottom, clear of the home indicator.
 * Put it after the part that scrolls (`PanelBody`, or a `min-h-0 flex-1 overflow-y-auto` block) in
 * a column that fills the screen. `message` (an error) shows right above the buttons.
 */
export function ActionBar({
  message,
  className,
  children,
}: {
  message?: ReactNode;
  /** For another side padding, to line up with the content above. */
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="action-bar"
      className={cn(
        "border-line flex shrink-0 flex-col gap-2 border-t px-4 pt-3 pb-[max(0.75rem,var(--panel-bottom-inset,env(safe-area-inset-bottom)))]",
        className,
      )}
    >
      {message}
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
