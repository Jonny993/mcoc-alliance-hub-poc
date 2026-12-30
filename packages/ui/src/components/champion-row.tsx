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
  /** A last column of fixed width, so it lines up from row to row (for example "2/5 placed"). */
  trailing?: ReactNode;
  /** No portrait: for rows under a header that already shows the champion. */
  hideAvatar?: boolean;
}

/** Width of the `trailing` column, shared by rows and headers so they line up. */
const TRAILING = "w-20 shrink-0 text-center";

/** A champion you can tap in a list: portrait, name and its details. */
export function ChampionRow({
  champion,
  danger = false,
  globalIcon,
  note,
  detail,
  subdetail,
  trailing,
  hideAvatar = false,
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
      {!hideAvatar && (
        <GlobalAvatar
          champion={champion}
          globalIcon={globalIcon}
          danger={danger}
          className="size-9"
        />
      )}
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
      {trailing !== undefined && (
        <span className={cn(TRAILING, "text-caption text-fg-muted")}>{trailing}</span>
      )}
    </button>
  );
}

/**
 * The champion line above its rows in a list (for example the players who own it): same columns as
 * {@link ChampionRow}, plain text and not tappable, unless `onClick` is given (the champion can be
 * chosen on its own, for example without a player).
 */
export function ChampionRowHeader({
  champion,
  danger = false,
  globalIcon,
  note,
  detail,
  trailing,
  onClick,
  className,
}: Omit<ChampionRowContent, "subdetail"> & { onClick?: () => void; className?: string }) {
  const content = (
    <>
      <GlobalAvatar
        champion={champion}
        globalIcon={globalIcon}
        danger={danger}
        className="size-9"
      />
      <span className="min-w-0 flex-1">
        <span className="text-body-strong block break-words">{champion.name}</span>
        {note}
      </span>
      {detail !== undefined && (
        <span className="text-caption text-fg-muted shrink-0 text-right">{detail}</span>
      )}
      {trailing !== undefined && (
        <span className={cn(TRAILING, "text-caption text-fg-muted")}>{trailing}</span>
      )}
    </>
  );
  const base = "text-body flex min-h-12 w-full items-center gap-3 px-2 py-1";
  if (onClick) {
    return (
      <button
        type="button"
        data-slot="champion-row-header"
        className={cn(
          base,
          "border-line hover:bg-surface-2 cursor-pointer rounded-md border text-left",
          className,
        )}
        // The search field keeps the focus while the header is tapped: no keyboard flicker.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }
  return (
    <div data-slot="champion-row-header" className={cn(base, className)}>
      {content}
    </div>
  );
}
