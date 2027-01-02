"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps } from "react";

import { cn } from "@mcoc/ui/lib/cn";

import { isRouteLoading, subscribeRouteLoading } from "@/features/shared/route-loading-state";

import { reopensPage } from "./reopen";

/**
 * How long the icon of a tapped entry blinks when the loader of the section never shows (the page
 * is already there, or it is the page already open): long enough to be seen, a few blinks at most.
 */
export const TAP_BLINK_MS = 900;
/** The most it blinks, in case the loader does not go away. */
const TAP_BLINK_MAX_MS = 20_000;

/**
 * The icon blinks while the entry is marked as tapped (reduced motion: it only dims). It is the
 * first child of the link in every menu, and only its opacity changes, so nothing moves.
 */
const tappedIcon =
  "data-tapped:[&>svg]:opacity-50 motion-safe:data-tapped:[&>svg]:animate-[nav-blink_0.7s_ease-in-out_infinite]";

/**
 * The link of the menus (it takes the plain string hrefs of the design-system navigation).
 * Tapping the page already open goes to its top and reloads the data instead of navigating to it
 * again: in `next dev` that navigation sends two requests, and a few quick taps make the Next
 * router log a use() error (#174).
 * A tap is answered at once: the icon blinks whatever the navigation does, and stops when the
 * loader of the section goes away (the page is there), or after a moment if no loader showed. The
 * link status of Next is no help here, as it ends as soon as the loading screen of the section is
 * shown, which in production is after a few milliseconds.
 */
export function NavLink({
  href,
  className,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string }) {
  const router = useRouter();
  const [tapped, setTapped] = useState(false);
  const stop = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const startBlink = () => {
    stop.current?.();
    setTapped(true);
    let sawLoader = isRouteLoading();
    const end = () => {
      clearTimeout(timer);
      unsubscribe();
      stop.current = undefined;
      setTapped(false);
    };
    // No loader in sight: the page is already there, so a short blink is enough.
    let timer = setTimeout(end, sawLoader ? TAP_BLINK_MAX_MS : TAP_BLINK_MS);
    const unsubscribe = subscribeRouteLoading(() => {
      if (isRouteLoading()) {
        sawLoader = true;
        clearTimeout(timer);
        timer = setTimeout(end, TAP_BLINK_MAX_MS);
      } else if (sawLoader) {
        end();
      }
    });
    stop.current = end;
  };
  return (
    <Link
      {...props}
      href={href as Route}
      className={cn(className, tappedIcon)}
      data-tapped={tapped ? "" : undefined}
      onClick={(event) => {
        startBlink();
        if (!reopensPage(event, href, window.location)) return;
        event.preventDefault();
        window.scrollTo({ top: 0 });
        router.refresh();
      }}
    />
  );
}
