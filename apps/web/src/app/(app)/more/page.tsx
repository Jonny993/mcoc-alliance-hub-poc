import { ChevronRight } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { PageTitle } from "@mcoc/ui/page-title";

import { sectionHref } from "@/features/alliance/slug";
import { getMenuAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { getNoticeCounts } from "@/features/notifications/queries";
import { WaitingBadge } from "@/features/notifications/notice-counts";
import { isShown, moreIds, navGroups } from "@/features/shell/navigation";

export const metadata: Metadata = { title: "More" };

/** Phone only: the sections that do not fit in the bottom bar, grouped as in the sidebar. */
export default async function MorePage() {
  const { hubAdmin } = await getViewer();
  const access = await getMenuAccess().catch(() => null);
  const waiting = (await getNoticeCounts()).waiting > 0;
  const shown = moreIds.filter((id) =>
    isShown(id, { admin: hubAdmin, planner: hubAdmin || mayPlan(access?.role) }),
  );
  const groups = navGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => shown.includes(item.id)) }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="page-container">
      <PageTitle>More</PageTitle>
      {groups.map((group) => (
        <section key={group.label} className="flex flex-col gap-2">
          <h2 className="text-overline text-fg-muted uppercase">{group.label}</h2>
          <ul className="rounded-card border-line bg-surface flex flex-col overflow-hidden border">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id} className="border-line border-b last:border-b-0">
                  <Link
                    href={
                      sectionHref(
                        access?.slug,
                        // With somebody waiting, Members opens on them.
                        item.id === "members" && waiting ? `${item.href}?tab=invites` : item.href,
                      ) as Route
                    }
                    className="min-h-touch-target text-body-strong text-fg hover:bg-surface-2 flex items-center gap-3 px-4 py-3"
                  >
                    <Icon aria-hidden className="text-fg-muted size-5" />
                    <span className="flex-1">{item.label}</span>
                    {item.id === "members" && <WaitingBadge />}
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
