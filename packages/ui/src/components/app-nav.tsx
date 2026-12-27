import type { ComponentType, ElementType, ReactNode } from "react";

import { cn } from "../lib/cn";
import { CountBadge } from "./badge";

export interface NavItem {
  id: string;
  href: string;
  /** Full label (sidebar). */
  label: string;
  /** Short label for the bottom bar and the tablet rail. */
  shortLabel?: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** Something behind this entry needs attention. `label` is for screen readers. */
  badge?: { count: number; label: string } | undefined;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Link component used by the navigation (for example Next.js `Link`). Defaults to `<a>`. */
type LinkLike = ElementType<{
  href: string;
  className?: string;
  "aria-current"?: "page" | undefined;
  children?: ReactNode;
}>;

interface BaseNavProps {
  /** Id of the active item. */
  current?: string | undefined;
  linkAs?: LinkLike | undefined;
  className?: string | undefined;
}

function NavLink({
  item,
  current,
  linkAs: Link = "a",
  className,
  short,
  row,
}: {
  item: NavItem;
  current?: string | undefined;
  linkAs?: LinkLike | undefined;
  className: string;
  short?: boolean;
  /** Icon and label side by side: the count goes at the end instead of on the icon. */
  row?: boolean;
}) {
  const Icon = item.icon;
  const active = item.id === current;
  return (
    <Link href={item.href} className={className} aria-current={active ? "page" : undefined}>
      <Icon aria-hidden className="size-[22px] shrink-0" />
      <span className="max-w-full truncate">
        {short ? (item.shortLabel ?? item.label) : item.label}
      </span>
      {item.badge && (
        <CountBadge
          {...item.badge}
          // Over the icon it takes no room, so the entry looks the same with and without it.
          className={row ? "ml-auto" : "absolute top-1 left-1/2 ml-1.5"}
        />
      )}
    </Link>
  );
}

/** Phone: five destinations in a bar at the bottom of the screen. */
export function BottomNav({
  items,
  current,
  linkAs,
  className,
}: BaseNavProps & { items: NavItem[] }) {
  return (
    <nav
      aria-label="Main"
      data-slot="bottom-nav"
      className={cn(
        "border-line bg-surface grid border-t pb-[calc(env(safe-area-inset-bottom)/2)]",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <NavLink
          key={item.id}
          item={item}
          current={current}
          linkAs={linkAs}
          short
          className="text-caption text-fg-muted aria-[current=page]:text-accent-ink relative flex h-14 flex-col items-center justify-center gap-0.5"
        />
      ))}
    </nav>
  );
}

/** Tablet: a 96px icon rail with every section. */
export function NavRail({
  groups,
  current,
  linkAs,
  className,
  footer,
}: BaseNavProps & { groups: NavGroup[]; footer?: ReactNode }) {
  return (
    <nav
      aria-label="Main"
      data-slot="nav-rail"
      className={cn(
        "w-nav-rail border-line bg-surface flex flex-col gap-1 border-r px-3 py-4",
        className,
      )}
    >
      {groups.flatMap((group) =>
        group.items.map((item) => (
          <NavLink
            key={item.id}
            item={item}
            current={current}
            linkAs={linkAs}
            short
            className="text-fg-muted hover:text-fg aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink relative flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-md text-[11px] font-medium"
          />
        )),
      )}
      {footer && <div className="mt-auto flex flex-col items-center gap-1 pt-2">{footer}</div>}
    </nav>
  );
}

/** Desktop: a 252px sidebar grouped by area, with a brand slot on top and a footer slot. */
export function Sidebar({
  groups,
  current,
  linkAs,
  className,
  header,
  footer,
}: BaseNavProps & { groups: NavGroup[]; header?: ReactNode; footer?: ReactNode }) {
  return (
    <aside
      data-slot="sidebar"
      className={cn(
        "w-nav-sidebar border-line bg-surface flex flex-col border-r px-3 py-4",
        className,
      )}
    >
      {header}
      <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5">
        {groups.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            <span className="text-overline text-fg-muted px-2.5 pt-3.5 pb-1.5 uppercase">
              {group.label}
            </span>
            {group.items.map((item) => (
              <NavLink
                key={item.id}
                item={item}
                current={current}
                linkAs={linkAs}
                row
                className="text-fg hover:bg-surface-2 aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink [&_svg]:text-fg-muted aria-[current=page]:[&_svg]:text-accent-ink flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] aria-[current=page]:font-semibold [&_svg]:size-[18px]"
              />
            ))}
          </div>
        ))}
      </nav>
      {footer}
    </aside>
  );
}
