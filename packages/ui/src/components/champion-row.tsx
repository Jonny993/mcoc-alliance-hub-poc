import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";
import { GlobalAvatar } from "./champion-avatar";

export interface ChampionRowContent {
  champion: ComponentProps<typeof GlobalAvatar>["champion"];
  /** Red ring: the champion is a duplicate. */
  danger?: boolean;
  /** The icon of the global that applies to this champion; leave it out when none does. */
  globalIcon?: string | undefined;
  /** Under the name, for example "Duplicate: already on node 12". */
  note?: ReactNode;
  /** On the right: class, or stars and rank. */
  detail?: ReactNode;
  /** Second line on the right, for example "3 players". */
  subdetail?: ReactNode;
}

/** A champion you can tap in a list: portrait, name and its details. */
export function ChampionRow({
  champion,
  danger = false,
  globalIcon,
  note,
  detail,
  subdetail,
  className,
  ...props
}: ChampionRowContent & Omit<ComponentProps<"button">, "children">) {
  return (
    <button
      type="button"
      data-slot="champion-row"
      className={cn(
        "hover:bg-surface-2 aria-selected:bg-surface-2 text-body flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-2 py-1 text-left disabled:cursor-default disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <GlobalAvatar
        champion={champion}
        globalIcon={globalIcon}
        danger={danger}
        className="size-9"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate">{champion.name}</span>
        {note}
      </span>
      {(detail !== undefined || subdetail !== undefined) && (
        <span className="text-caption text-fg-muted shrink-0 text-right">
          {detail}
          {subdetail !== undefined && <span className="block">{subdetail}</span>}
        </span>
      )}
    </button>
  );
}
