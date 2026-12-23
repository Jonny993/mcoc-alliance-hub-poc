import type { ReactNode } from "react";

import { cn } from "../lib/cn";

/** The screen title, one per screen, in the theme's heading face, with optional actions on the right. */
export function PageTitle({
  children,
  actions,
  className,
}: {
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="page-title"
      className={cn("flex items-center justify-between gap-3", className)}
    >
      <h1 className="heading text-page-title text-fg md:text-[32px] md:leading-9">{children}</h1>
      {actions}
    </div>
  );
}
