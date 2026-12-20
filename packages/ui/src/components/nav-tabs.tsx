import type { ReactNode } from "react";

import { cn } from "../lib/cn";

export interface NavTabItem {
  id: string;
  href: string;
  label: ReactNode;
}

export interface NavTabLinkProps<T extends NavTabItem = NavTabItem> {
  item: T;
  className: string;
  "aria-current": "page" | undefined;
}

export interface NavTabsProps<T extends NavTabItem = NavTabItem> {
  items: readonly T[];
  /** `id` of the current item. */
  current: string;
  /** Accessible name of the navigation, for example "Admin sections". */
  label: string;
  /** Renders one link with the router's component (for example Next's `Link`); an anchor by default. */
  renderLink?: (props: NavTabLinkProps<T>) => ReactNode;
  className?: string;
}

const anchor = ({ item, ...props }: NavTabLinkProps) => (
  <a href={item.href} {...props}>
    {item.label}
  </a>
);

/** Tabs that are links to different pages (sections of one area), styled like `TabsList`. */
export function NavTabs<T extends NavTabItem>({
  items,
  current,
  label,
  renderLink = anchor as (props: NavTabLinkProps<T>) => ReactNode,
  className,
}: NavTabsProps<T>) {
  return (
    <nav
      aria-label={label}
      data-slot="nav-tabs"
      className={cn("border-line flex gap-1 overflow-x-auto border-b", className)}
    >
      {items.map((item) => {
        const active = item.id === current;
        return (
          <span key={item.id} className="contents">
            {renderLink({
              item,
              "aria-current": active ? "page" : undefined,
              className: cn(
                "text-small -mb-px shrink-0 border-b-2 px-4 py-2 font-semibold whitespace-nowrap",
                active
                  ? "border-accent-ink text-fg"
                  : "text-fg-muted hover:text-fg border-transparent",
              ),
            })}
          </span>
        );
      })}
    </nav>
  );
}
