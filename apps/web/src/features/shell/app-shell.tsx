"use client";

import { ChevronDown, Settings } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";

import { BottomNav, NavRail, Sidebar, type NavItem } from "@mcoc/ui/app-nav";
import { Logo } from "@mcoc/ui/logo";

import { PageLoading } from "@/features/shared/page-loading";
import { appLogoVariant } from "@/lib/brand";

import { bottomItems, isShown, moreIds, navGroups, sectionIdForPath } from "./navigation";
import { sectionHref } from "@/features/alliance/slug";

/** Next.js Link for the design-system navigation, which passes plain string hrefs. */
function NavLink({
  href,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return (
    <Link href={href as Route} {...props}>
      {children}
      <PageLoading />
    </Link>
  );
}

function RailSettingsLink({ active }: { active: boolean }) {
  return (
    <Link
      href="/settings"
      aria-label="Settings"
      aria-current={active ? "page" : undefined}
      className="text-fg-muted hover:text-fg aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink flex size-10 items-center justify-center rounded-md"
    >
      <Settings aria-hidden className="size-[22px]" />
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
  allianceSlug,
  showAdmin = false,
  showPlanning = false,
  canSwitch = false,
  sidebarAccount,
  railAccount,
}: {
  children: ReactNode;
  /** The alliance being looked at: MCOC Alliance HUB is the container, the alliance is inside it. */
  allianceName?: string | undefined;
  /** Address of the alliance, for the links to its sections. */
  allianceSlug?: string | undefined;
  /** There is more than one alliance to choose from, or one to add. */
  canSwitch?: boolean;
  /** The hub admin sees the Admin section. */
  showAdmin?: boolean;
  /** Officers and the hub admin see the Admin group. */
  showPlanning?: boolean;
  /** Signed-in person with sign-out, on desktop (slot, so the shell stays free of server code). */
  sidebarAccount?: ReactNode;
  /** Same, compact, for the tablet rail. */
  railAccount?: ReactNode;
}) {
  const pathname = usePathname();
  const current = sectionIdForPath(pathname);
  const inAlliance = (entry: NavItem) => ({
    ...entry,
    href: sectionHref(allianceSlug, entry.href),
  });
  const groups = navGroups
    .map((group) => ({
      ...group,
      items: group.items
        .filter((entry) => isShown(entry.id, { admin: showAdmin, planner: showPlanning }))
        .map(inAlliance),
    }))
    .filter((group) => group.items.length > 0);
  const bottomCurrent = current && moreIds.includes(current) ? "more" : current;

  return (
    <div className="flex min-h-dvh">
      <NavRail
        groups={groups}
        current={current}
        linkAs={NavLink}
        footer={
          <>
            <RailSettingsLink active={current === "settings"} />
            {railAccount}
          </>
        }
        className="sticky top-0 hidden h-dvh shrink-0 overflow-y-auto md:flex lg:hidden"
      />
      <Sidebar
        groups={groups}
        current={current}
        linkAs={NavLink}
        header={<Brand />}
        footer={
          <div className="flex flex-col gap-2">
            <Link
              href="/settings"
              aria-current={current === "settings" ? "page" : undefined}
              className="text-fg hover:bg-surface-2 aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px]"
            >
              <Settings aria-hidden className="text-fg-muted size-[18px]" />
              Settings
            </Link>
            {sidebarAccount}
          </div>
        }
        className="sticky top-0 hidden h-dvh shrink-0 overflow-y-auto lg:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-line flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-2.5 md:border-b md:px-6 md:pt-3.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* The sidebar has the logo from desktop up. */}
            <Logo variant={appLogoVariant} size={32} className="shrink-0 lg:hidden" />
            <div className="flex min-w-0 flex-col">
              <span className="text-caption text-fg-muted">MCOC Alliance HUB</span>
              {canSwitch ? (
                <Link
                  href="/dashboard"
                  aria-label="My alliances"
                  className="text-small text-fg hover:text-accent-ink flex min-w-0 items-center gap-1 font-semibold"
                >
                  <span className="truncate">{allianceName ?? "Choose an alliance"}</span>
                  <ChevronDown aria-hidden className="text-fg-muted size-4 shrink-0" />
                </Link>
              ) : (
                <span className="text-small text-fg truncate font-semibold">{allianceName}</span>
              )}
            </div>
          </div>
        </header>

        <main className="flex flex-1 flex-col px-4 pt-2 pb-[calc(var(--spacing-nav-bottom)+env(safe-area-inset-bottom)/2+1.5rem)] md:px-6 md:pt-6 md:pb-8 lg:px-8">
          {children}
        </main>
      </div>

      <BottomNav
        items={bottomItems.map(inAlliance)}
        current={bottomCurrent}
        linkAs={NavLink}
        className="fixed inset-x-0 bottom-0 z-10 md:hidden"
      />
    </div>
  );
}
