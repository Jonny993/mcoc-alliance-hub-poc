"use client";

import { Trash2 } from "lucide-react";
import { useRef, useState, type ComponentProps, type PointerEvent, type ReactNode } from "react";

import { cn } from "../lib/cn";

export interface ListRowProps extends Omit<ComponentProps<"li">, "title"> {
  leading?: ReactNode;
  title: ReactNode;
  /** Badges and counts under the title. */
  meta?: ReactNode;
  /** Actions on desktop, or a chevron when the row opens a detail. */
  trailing?: ReactNode;
  /**
   * Makes the row removable with a swipe to the left. It is called once the row has slid out; the
   * row must then leave the list. Wide screens need a button of their own.
   */
  onSwipeRemove?: () => void;
  /** The classes of the part that slides (padding, hover), when `onSwipeRemove` is set. */
  contentClassName?: string;
}

/** How far a row is dragged, in pixels, before letting go removes it. */
export const SWIPE_REMOVE_DISTANCE = 96;
/** Movement before it is clear whether the finger scrolls the page or drags the row. */
const SLOP = 8;
/** How long the row takes to slide out before it is removed. */
const SLIDE_OUT_MS = 150;

/** A member, player or counter in a list. Use inside `<ul>`; wrap the title in a link when the row opens a detail. */
export function ListRow({
  leading,
  title,
  meta,
  trailing,
  onSwipeRemove,
  contentClassName,
  className,
  ...props
}: ListRowProps) {
  const body = (
    <>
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
    </>
  );
  if (!onSwipeRemove) {
    return (
      <li
        data-slot="list-row"
        className={cn("border-line text-fg flex items-center gap-3 border-b py-3", className)}
        {...props}
      >
        {body}
      </li>
    );
  }
  return (
    <SwipeableRow
      onSwipeRemove={onSwipeRemove}
      className={className}
      contentClassName={contentClassName}
      {...props}
    >
      {body}
    </SwipeableRow>
  );
}

function SwipeableRow({
  onSwipeRemove,
  className,
  contentClassName,
  children,
  ...props
}: Omit<ComponentProps<"li">, "title"> & {
  onSwipeRemove: () => void;
  contentClassName?: string | undefined;
}) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [gone, setGone] = useState(false);
  const start = useRef<{ x: number; y: number; axis: "x" | "y" | null } | null>(null);
  const moved = useRef(false);
  const width = useRef(0);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" || !event.isPrimary || gone) return;
    start.current = { x: event.clientX, y: event.clientY, axis: null };
    moved.current = false;
    width.current = event.currentTarget.offsetWidth;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = start.current;
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (from.axis === null) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      from.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (from.axis === "x") {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }
    }
    if (from.axis !== "x") return;
    moved.current = true;
    setOffset(Math.min(0, dx));
  };
  const finish = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const from = start.current;
    start.current = null;
    setDragging(false);
    if (from?.axis !== "x") return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!cancelled && offset <= -SWIPE_REMOVE_DISTANCE) {
      setGone(true);
      setOffset(-width.current);
      // After the slide-out, which lasts `duration-150`.
      window.setTimeout(onSwipeRemove, SLIDE_OUT_MS);
    } else {
      setOffset(0);
    }
  };

  return (
    <li
      data-slot="list-row"
      data-swipeable
      className={cn(
        "border-line text-fg relative overflow-hidden border-b transition-[opacity] duration-150",
        gone && "opacity-0",
        className,
      )}
      {...props}
    >
      <div
        aria-hidden
        className="bg-danger/20 text-danger absolute inset-y-0 right-0 flex items-center justify-end px-6"
        style={{ width: Math.max(0, -offset) }}
      >
        <Trash2 className="size-5" />
      </div>
      <div
        className={cn(
          "bg-surface relative flex touch-pan-y items-center gap-3 py-3",
          !dragging && "transition-transform duration-150",
          contentClassName,
        )}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finish(event, false)}
        onPointerCancel={(event) => finish(event, true)}
        // A drag that ends on the link must not open it.
        onClickCapture={(event) => {
          if (moved.current) {
            event.preventDefault();
            event.stopPropagation();
            moved.current = false;
          }
        }}
      >
        {children}
      </div>
    </li>
  );
}
