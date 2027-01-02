"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps } from "react";

import { cn } from "@mcoc/ui/lib/cn";

import { reopensPage } from "./reopen";

/** How long the icon of a tapped entry blinks: long enough to be seen, a few blinks at most. */
export const TAP_BLINK_MS = 900;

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
 * A tap is answered at once: the icon blinks for a moment, whatever the navigation does. The link
 * status of Next is no help here, as it ends as soon as the loading screen of the section is
 * shown, which in production is after a few milliseconds.
 */
export function NavLink({
  href,
  className,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string }) {
  const router = useRouter();
  const [tapped, setTapped] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Link
      {...props}
      href={href as Route}
      className={cn(className, tappedIcon)}
      data-tapped={tapped ? "" : undefined}
      onClick={(event) => {
        clearTimeout(timer.current);
        setTapped(true);
        timer.current = setTimeout(() => setTapped(false), TAP_BLINK_MS);
        if (!reopensPage(event, href, window.location)) return;
        event.preventDefault();
        window.scrollTo({ top: 0 });
        router.refresh();
      }}
    />
  );
}
