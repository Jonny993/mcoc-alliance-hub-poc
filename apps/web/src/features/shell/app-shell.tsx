"use client";

import { ChevronDown, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { BottomNav, NavRail, Sidebar, type NavItem } from "@mcoc/ui/app-nav";
import { Logo } from "@mcoc/ui/logo";

import { InstallButton } from "@/features/install/install-button";
import { BellButton } from "@/features/notifications/bell-button";
import { useNoticeCounts, WAITING_LABEL } from "@/features/notifications/notice-counts";
import { appLogoVariant } from "@/lib/brand";

import { BackArrow, TrackBack } from "./back-navigation";
import { NavLink } from "./nav-link";
import { withPendingIcon } from "./pending-icon";
import { slugInPath, type ShellAlliance } from "./open-alliance";
import { bottomItems, isShown, moreIds, navGroups, sectionIdForPath } from "./navigation";
import { sectionHref } from "@/features/alliance/slug";
import { mayPlan } from "@/features/auth/access-rules";

function RailSettingsLink({ active }: { active: boolean }) {
  return (
    <NavLink
      href="/settings"
      aria-current={active ? "page" : undefined}
      className="text-fg-muted hover:text-fg aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink text-tag flex min-h-[58px] w-full flex-col items-center justify-center gap-1 rounded-md font-medium"
    >
      <Settings aria-hidden className="size-[22px]" />
      Settings
    </NavLink>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2.5 pb-2">
      <Logo variant={appLogoVariant} size={32} />
      <span className="heading text-fg text-small font-bold">MCOC Alliance HUB</span>
    </Link>
  );
}

/**
 * The app shell: bottom bar on phone, icon rail on tablet, sidebar on desktop,
 * and a contextual header. Pages render inside `children`.
 */
export function AppShell({
  children,
  allianceName: nameAtLoad,
  allianceSlug: slugAtLoad,
  alliances = [],
  showAdmin = false,
  showPlanning: planningAtLoad = false,
  canSwitch = false,
  sidebarAccount,
}: {
  children: ReactNode;
  /** The alliance being looked at: MCOC Alliance HUB is the container, the alliance is inside it. */
  allianceName?: string | undefined;
  /** Address of the alliance, for the links to its sections. */
  allianceSlug?: string | undefined;
  /** Every alliance the viewer can enter, to follow the address from one to another. */
  alliances?: readonly ShellAlliance[] | undefined;
  /** There is more than one alliance to choose from, or one to add. */
  canSwitch?: boolean;
  /** The hub admin sees the Admin section. */
  showAdmin?: boolean;
  /** Officers and the hub admin see the Admin group. */
  showPlanning?: boolean;
  /** Signed-in person with sign-out, on desktop (slot, so the shell stays free of server code). */
  sidebarAccount?: ReactNode;
}) {
  const pathname = usePathname();
  // The shell is rendered once, on the first page: from then on the address says which alliance is
  // open, and a shared page (Champions, Settings) keeps the last one.
  const inPath = slugInPath(alliances, pathname);
  const [lastSlug, setLastSlug] = useState(slugAtLoad);
  if (inPath && inPath !== lastSlug) setLastSlug(inPath);
  const open = alliances.find((alliance) => alliance.slug === (inPath ?? lastSlug));
  const allianceSlug = open?.slug ?? slugAtLoad;
  const allianceName = open?.name ?? nameAtLoad;
  const showPlanning = open ? showAdmin || mayPlan(open.role) : planningAtLoad;
  const current = sectionIdForPath(pathname);
  const { waiting } = useNoticeCounts().counts;
  const badge = waiting > 0 ? { count: waiting, label: WAITING_LABEL } : undefined;
  // With somebody waiting, Members opens on them.
  const inAlliance = (entry: NavItem) => ({
    ...entry,
    // The tapped entry shows a spinner at once in place of its icon.
    icon: withPendingIcon(entry.icon),
    href:
      // Activities opens on the alliance the header shows, which the server cannot always tell.
      entry.id === "activity" && allianceSlug
        ? `${entry.href}?from=${allianceSlug}`
        : sectionHref(
            allianceSlug,
            entry.id === "members" && badge ? `${entry.href}?tab=invites` : entry.href,
          ),
    // On phone Members is inside More.
    ...(entry.id === "members" || entry.id === "more" ? { badge } : {}),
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
        footer={<RailSettingsLink active={current === "settings"} />}
        className="sticky top-0 hidden h-dvh shrink-0 overflow-y-auto md:flex lg:hidden"
      />
      <Sidebar
        groups={groups}
        current={current}
        linkAs={NavLink}
        header={<Brand />}
        footer={
          <div className="flex flex-col gap-2">
            <NavLink
              href="/settings"
              aria-current={current === "settings" ? "page" : undefined}
              className="text-fg hover:bg-surface-2 aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink text-small flex h-9 items-center gap-2.5 rounded-md px-2.5"
            >
              <Settings aria-hidden className="text-fg-muted size-[18px]" />
              Settings
            </NavLink>
            {sidebarAccount}
          </div>
        }
        className="sticky top-0 hidden h-dvh shrink-0 overflow-y-auto lg:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-line flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+2.25rem)] pb-1 md:border-b md:px-6 md:pt-3.5 md:pb-2.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <TrackBack />
            {/* The arrow takes the place of the logo; from desktop up the sidebar has the logo. */}
            <BackArrow
              fallback={<Logo variant={appLogoVariant} size={32} className="shrink-0 lg:hidden" />}
            />
            <div className="flex min-w-0 flex-col">
              <span className="text-caption text-fg-muted">MCOC Alliance HUB</span>
              {canSwitch ? (
                <Link
                  href="/dashboard"
                  aria-label="My alliances"
                  className="text-small text-fg hover:text-accent-ink -my-2 flex min-w-0 items-center gap-1 py-2 font-semibold"
                >
                  <span className="truncate">{allianceName ?? "Choose an alliance"}</span>
                  <ChevronDown aria-hidden className="text-fg-muted size-4 shrink-0" />
                </Link>
              ) : (
                <span className="text-small text-fg truncate font-semibold">{allianceName}</span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <InstallButton />
            <BellButton />
          </div>
        </header>

        <main className="flex flex-1 flex-col px-4 pt-1 pb-[calc(var(--spacing-nav-bottom)+env(safe-area-inset-bottom)/2+1.5rem)] md:px-6 md:pt-6 md:pb-8 lg:px-8">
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
