"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

import { cn } from "../lib/cn";
import { Button } from "./button";
import { NativeSelect } from "./input";

export interface PaginationProps {
  /** The page shown, counting from 0. */
  page: number;
  pageCount: number;
  /** How many rows there are in all, for "1–50 of 340". */
  total: number;
  pageSize: number;
  /** The sizes to choose from; leave out for no "rows per page" menu. */
  pageSizes?: readonly number[];
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  disabled?: boolean;
  className?: string;
}

/** The numbers to show: first, last, the current one and its neighbours, with "…" for the gaps. */
export function pageWindow(page: number, pageCount: number): (number | "gap")[] {
  const wanted = new Set([0, pageCount - 1, page - 1, page, page + 1]);
  const shown = [...wanted].filter((n) => n >= 0 && n < pageCount).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  for (const n of shown) {
    const last = result[result.length - 1];
    if (typeof last === "number" && n - last > 1) result.push("gap");
    result.push(n);
  }
  return result;
}

/**
 * The bar under a long table or list: rows per page, which rows are shown and the page numbers.
 * Wide screens show the numbers; a phone shows "Page 2 / 7" between the arrows.
 */
export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  pageSizes,
  onPageChange,
  onPageSizeChange,
  disabled = false,
  className,
}: PaginationProps) {
  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  const atStart = page <= 0;
  const atEnd = page >= pageCount - 1;
  const arrow = (
    label: string,
    target: number,
    off: boolean,
    icon: React.ReactNode,
    ends = false,
  ) => (
    <Button
      size="sm"
      className={cn("w-9 px-0", ends && "max-md:inline-flex md:hidden @3xl:inline-flex")}
      aria-label={label}
      disabled={disabled || off}
      onClick={() => onPageChange(target)}
    >
      {icon}
    </Button>
  );
  return (
    <nav
      aria-label="Pages"
      data-slot="pagination"
      className={cn(
        "border-line bg-surface rounded-card @container flex flex-col gap-3 border p-3 md:flex-row md:items-center md:justify-between",
        className,
      )}
    >
      <div className="text-fg-muted flex items-center justify-between gap-3 text-[13px] md:justify-start">
        {pageSizes && onPageSizeChange && (
          <label className="flex items-center gap-2">
            <span className="whitespace-nowrap max-md:sr-only md:@max-3xl:sr-only">
              Rows per page
            </span>
            <NativeSelect
              aria-label="Rows per page"
              className="w-28"
              defaultValue={String(pageSize)}
              disabled={disabled}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        <span className="whitespace-nowrap">
          {from}–{to} of {total}
        </span>
      </div>
      <div className="flex items-center justify-between gap-1.5 md:justify-end">
        {arrow("First page", 0, atStart, <ChevronsLeft aria-hidden />, true)}
        {arrow("Previous page", page - 1, atStart, <ChevronLeft aria-hidden />)}
        <span className="text-body-strong px-2 md:hidden">
          Page {page + 1} / {pageCount}
        </span>
        <div className="hidden items-center gap-1.5 md:flex">
          {pageWindow(page, pageCount).map((entry, index) =>
            entry === "gap" ? (
              <span key={`gap-${index}`} aria-hidden className="text-fg-muted px-1">
                …
              </span>
            ) : (
              <Button
                key={entry}
                size="sm"
                className="min-w-9 px-2"
                variant={entry === page ? "primary" : "secondary"}
                aria-label={`Page ${entry + 1}`}
                aria-current={entry === page ? "page" : undefined}
                disabled={disabled}
                onClick={() => onPageChange(entry)}
              >
                {entry + 1}
              </Button>
            ),
          )}
        </div>
        {arrow("Next page", page + 1, atEnd, <ChevronRight aria-hidden />)}
        {arrow("Last page", pageCount - 1, atEnd, <ChevronsRight aria-hidden />, true)}
      </div>
    </nav>
  );
}
