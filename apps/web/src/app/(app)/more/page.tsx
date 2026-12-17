import { ChevronRight, Settings } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { PageTitle } from "@mcoc/ui/page-title";

import { moreIds, navGroups } from "@/features/shell/navigation";

export const metadata: Metadata = { title: "More" };

/** Phone only: the sections that do not fit in the bottom bar, grouped as in the sidebar. */
export default function MorePage() {
  const groups = navGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => moreIds.includes(item.id)) }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <PageTitle>More</PageTitle>
      {[
        ...groups,
        {
          label: "App",
          items: [{ id: "settings", href: "/settings", label: "Settings", icon: Settings }],
        },
      ].map((group) => (
        <section key={group.label} className="flex flex-col gap-2">
          <h2 className="text-overline text-fg-muted uppercase">{group.label}</h2>
          <ul className="rounded-card border-line bg-surface flex flex-col overflow-hidden border">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id} className="border-line border-b last:border-b-0">
                  <Link
                    href={item.href as Route}
                    className="min-h-touch-target text-body-strong text-fg hover:bg-surface-2 flex items-center gap-3 px-4 py-3"
                  >
                    <Icon aria-hidden className="text-fg-muted size-5" />
                    <span className="flex-1">{item.label}</span>
                    <ChevronRight aria-hidden className="text-fg-muted size-4" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
