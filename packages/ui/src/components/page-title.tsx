import type { ReactNode } from "react";

import { cn } from "../lib/cn";

/** The screen title, one per screen, in the theme's heading face, with optional actions on the right. */
export function PageTitle({
  children,
  actions,
  help,
  className,
}: {
  children: ReactNode;
  actions?: ReactNode;
  /** A `HelpButton`, shown right after the title. */
  help?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="page-title"
      className={cn("flex items-center justify-between gap-3", className)}
    >
      <div className="flex min-w-0 items-center gap-1">
        <h1 className="heading text-page-title text-fg md:text-[32px] md:leading-9">{children}</h1>
        {help}
      </div>
      {actions}
    </div>
  );
}
