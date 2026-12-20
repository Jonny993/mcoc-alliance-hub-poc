import { NavTabs } from "@mcoc/ui/nav-tabs";
import Link from "next/link";

import { LinkPending } from "@/features/shared/link-pending";

const tabs = [
  { id: "alliance", href: "/admin", label: "Alliance" },
  { id: "season", href: "/admin/season", label: "War season" },
] as const;

/** The two sections of the admin area. */
export function AdminTabs({ current }: { current: "alliance" | "season" }) {
  return (
    <NavTabs
      label="Admin sections"
      items={tabs}
      current={current}
      renderLink={({ item, ...props }) => (
        <Link href={item.href} {...props}>
          {item.label}
          <LinkPending />
        </Link>
      )}
    />
  );
}
