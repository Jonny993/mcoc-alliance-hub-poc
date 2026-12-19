import { cn } from "@mcoc/ui/lib/cn";
import Link from "next/link";

/** The two sections of the admin area. */
export function AdminTabs({ current }: { current: "alliance" | "season" }) {
  const tabs = [
    { id: "alliance", href: "/admin", label: "Alliance" },
    { id: "season", href: "/admin/season", label: "War season" },
  ] as const;
  return (
    <nav aria-label="Admin sections" className="border-line flex gap-1 border-b">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === current ? "page" : undefined}
          className={cn(
            "text-small -mb-px border-b-2 px-4 py-2 font-semibold",
            tab.id === current
              ? "border-accent-ink text-fg"
              : "text-fg-muted hover:text-fg border-transparent",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
