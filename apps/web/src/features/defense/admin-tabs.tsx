import { NavTabs } from "@mcoc/ui/nav-tabs";
import type { Route } from "next";
import Link from "next/link";

import { sectionHref } from "@/features/alliance/slug";
import { getAccess, getViewer } from "@/features/auth/access";
import { LinkPending } from "@/features/shared/link-pending";

const tabs = [
  { id: "alliance", href: "/admin", label: "Alliance" },
  { id: "season", href: "/admin/season", label: "War season" },
] as const;

/** The two sections of the admin area. Officers only have the war season, so no tabs. */
export async function AdminTabs({ current }: { current: "alliance" | "season" }) {
  if (!(await getViewer()).hubAdmin) return null;
  // With the database down the tabs still show; the page says what is unavailable.
  const slug = (await getAccess().catch(() => null))?.slug;
  return (
    <NavTabs
      label="Admin sections"
      items={tabs.map((tab) => ({ ...tab, href: sectionHref(slug, tab.href) }))}
      current={current}
      renderLink={({ item, ...props }) => (
        <Link {...props} href={item.href as Route}>
          {item.label}
          <LinkPending />
        </Link>
      )}
    />
  );
}
