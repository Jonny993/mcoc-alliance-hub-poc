import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";

export interface ListRowProps extends Omit<ComponentProps<"li">, "title"> {
  leading?: ReactNode;
  title: ReactNode;
  /** Badges and counts under the title. */
  meta?: ReactNode;
  /** Actions on desktop, or a chevron when the row opens a detail. */
  trailing?: ReactNode;
}

/** A member, player or counter in a list. Use inside `<ul>`; wrap the title in a link when the row opens a detail. */
export function ListRow({ leading, title, meta, trailing, className, ...props }: ListRowProps) {
  return (
    <li
      data-slot="list-row"
      className={cn("border-line text-fg flex items-center gap-3 border-b py-3", className)}
      {...props}
    >
      {leading}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="text-body-strong truncate">{title}</div>
        {meta != null && (
          <div className="text-fg-muted flex flex-wrap items-center gap-1.5 text-[13px] leading-[18px]">
            {meta}
          </div>
        )}
      </div>
      {trailing != null && (
        <div className="text-fg-muted flex shrink-0 items-center gap-2 text-[13px]">{trailing}</div>
      )}
    </li>
  );
}
