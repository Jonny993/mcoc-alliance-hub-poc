import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { LinkPending } from "@/features/shared/link-pending";

export interface Neighbour {
  name: string;
  /** Written instead of the name on a phone, when the name would be cut. */
  shortName?: string;
  href: string;
}

const linkClass =
  "min-h-touch-target text-control text-fg hover:bg-surface-2 inline-flex min-w-0 items-center gap-1 rounded-md px-2";

function NeighbourName({ neighbour }: { neighbour: Neighbour }) {
  if (!neighbour.shortName) return <span className="truncate">{neighbour.name}</span>;
  return (
    <>
      <span className="truncate max-md:sr-only">{neighbour.name}</span>
      <span aria-hidden className="md:hidden">
        {neighbour.shortName}
      </span>
    </>
  );
}

/** Previous and next of a details dialog, pinned at its bottom. */
export function DetailsNav({
  label,
  previous,
  next,
}: {
  /** Accessible name, for example "Other champions". */
  label: string;
  previous?: Neighbour | undefined;
  next?: Neighbour | undefined;
}) {
  return (
    <nav
      aria-label={label}
      className="border-line flex items-center justify-between gap-3 border-t px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:px-3"
    >
      {previous ? (
        <Link href={previous.href as Route} scroll={false} replace className={linkClass}>
          <LinkPending>
            <ChevronLeft aria-hidden className="size-4 shrink-0" />
          </LinkPending>
          <NeighbourName neighbour={previous} />
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.href as Route} scroll={false} replace className={linkClass}>
          <NeighbourName neighbour={next} />
          <LinkPending>
            <ChevronRight aria-hidden className="size-4 shrink-0" />
          </LinkPending>
        </Link>
      )}
    </nav>
  );
}
