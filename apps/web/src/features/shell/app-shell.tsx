"use client";

import { ChevronDown, Settings } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";

import { BottomNav, NavRail, Sidebar } from "@mcoc/ui/app-nav";
import { Logo } from "@mcoc/ui/logo";

import { appLogoVariant } from "@/lib/brand";

import { bottomItems, moreIds, navGroups, sectionIdForPath } from "./navigation";

/** Next.js Link for the design-system navigation, which passes plain string hrefs. */
function NavLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={href as Route} {...props} />;
}

function SettingsLink({ className }: { className?: string }) {
  return (
    <Link
      href="/settings"
      aria-label="Settings"
      className={`rounded-pill border-line bg-surface-2 text-fg hover:border-accent-ink inline-flex size-10 items-center justify-center border ${className ?? ""}`}
    >
      <Settings aria-hidden className="size-5" />
    </Link>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2.5 pb-2">
      <Logo variant={appLogoVariant} size={32} />
      <span className="heading text-fg text-[13px] font-bold">MCOC Alliance HUB</span>
    </Link>
  );
}

/**
 * The app shell: bottom bar on phone, icon rail on tablet, sidebar on desktop,
 * and a contextual header. Pages render inside `children`.
 */
export function AppShell({
  children,
  allianceName,
  showAdmin = false,
  account,
}: {
  children: ReactNode;
  /** The alliance being looked at: MCOC Alliance HUB is the container, the alliance is inside it. */
  allianceName?: string | undefined;
  /** The hub admin sees the Admin section. */
  showAdmin?: boolean;
  /** Sign-in state (a slot, so the shell stays free of server code). */
  account?: ReactNode;
}) {
  const pathname = usePathname();
  const current = sectionIdForPath(pathname);
  const groups = showAdmin
    ? navGroups
    : navGroups.map((group) => ({
        ...group,
        items: group.items.filter((entry) => entry.id !== "admin"),
      }));
  const bottomCurrent = current && moreIds.includes(current) ? "more" : current;

  return (
    <div className="flex min-h-dvh">
      <NavRail
        groups={groups}
        current={current}
        linkAs={NavLink}
        className="sticky top-0 hidden h-dvh shrink-0 overflow-y-auto md:flex lg:hidden"
      />
      <Sidebar
        groups={groups}
        current={current}
        linkAs={NavLink}
        header={<Brand />}
        footer={
          <Link
            href="/settings"
            aria-current={current === "settings" ? "page" : undefined}
            className="text-fg hover:bg-surface-2 aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px]"
          >
            <Settings aria-hidden className="text-fg-muted size-[18px]" />
            Settings
          </Link>
        }
        className="sticky top-0 hidden h-dvh shrink-0 overflow-y-auto lg:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-line flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-2.5 md:border-b md:px-6 md:pt-3.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* The sidebar has the logo from desktop up. */}
            <Logo variant={appLogoVariant} size={36} className="lg:hidden" />
            <div className="flex min-w-0 flex-col">
              <span className="text-caption text-fg-muted">MCOC Alliance HUB</span>
              <Link
                href="/hub"
                aria-label="My alliances"
                className="text-small text-fg hover:text-accent-ink flex min-w-0 items-center gap-1 font-semibold"
              >
                <span className="truncate">{allianceName ?? "Choose an alliance"}</span>
                <ChevronDown aria-hidden className="text-fg-muted size-4 shrink-0" />
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {account}
            <SettingsLink className="hidden md:inline-flex lg:hidden" />
          </div>
        </header>

        <main className="flex flex-1 flex-col px-4 pt-2 pb-[calc(var(--spacing-nav-bottom)+1.5rem)] md:px-6 md:pt-6 md:pb-8 lg:px-8">
          {children}
        </main>
      </div>

      <BottomNav
        items={bottomItems}
        current={bottomCurrent}
        linkAs={NavLink}
        className="fixed inset-x-0 bottom-0 z-10 md:hidden"
      />
    </div>
  );
}
