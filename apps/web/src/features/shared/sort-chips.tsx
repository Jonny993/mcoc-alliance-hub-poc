import { Chip, ChipCount } from "@mcoc/ui/chip";
import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";

import { ActionLink } from "@/features/shared/action-link";
import { LinkPending } from "@/features/shared/link-pending";
import { cycleSort, type SortCriterion, type SortDirection } from "@/lib/multi-sort";

/**
 * The sort chips of a list: a click adds a criterion first, a second click flips its direction, a
 * third takes it out. Roster and champions both use it, so they sort the same way.
 */
export function SortChips<K extends string>({
  keys,
  labels,
  sort,
  natural,
  hrefFor,
}: {
  keys: readonly K[];
  labels: Record<K, string>;
  sort: readonly SortCriterion<K>[];
  natural: (key: K) => SortDirection;
  /** Link for a new order; `undefined` is the default order. */
  hrefFor: (sort: SortCriterion<K>[] | undefined) => ComponentProps<typeof Link>["href"];
}) {
  return (
    <>
      {keys.map((key) => {
        const position = sort.findIndex((c) => c.key === key);
        const criterion = sort[position];
        const Arrow = (criterion?.direction ?? natural(key)) === "asc" ? ArrowUp : ArrowDown;
        return (
          <Chip asChild key={key}>
            <Link
              href={hrefFor(cycleSort(sort, key, natural))}
              scroll={false}
              aria-current={criterion ? "true" : undefined}
              aria-label={
                criterion
                  ? `${labels[key]}, priority ${position + 1}, ${criterion.direction === "asc" ? "ascending" : "descending"}`
                  : `Sort by ${labels[key]}`
              }
            >
              {labels[key]}
              <LinkPending size={12} />
              {criterion && (
                <>
                  <Arrow aria-hidden size={14} />
                  <ChipCount>{position + 1}</ChipCount>
                </>
              )}
            </Link>
          </Chip>
        );
      })}
    </>
  );
}

/** Back to the default order. */
export function SortReset({ href }: { href: ComponentProps<typeof Link>["href"] }) {
  return (
    <ActionLink href={href} icon={<RotateCcw aria-hidden size={16} />}>
      Reset order
    </ActionLink>
  );
}
