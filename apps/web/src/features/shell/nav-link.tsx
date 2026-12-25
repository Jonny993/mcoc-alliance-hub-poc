"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

import { reopensPage } from "./reopen";

/**
 * The link of the menus (it takes the plain string hrefs of the design-system navigation).
 * Tapping the page already open goes to its top and reloads the data instead of navigating to it
 * again: in `next dev` that navigation sends two requests, and a few quick taps make the Next
 * router log a use() error (#174).
 */
export function NavLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string }) {
  const router = useRouter();
  return (
    <Link
      {...props}
      href={href as Route}
      onClick={(event) => {
        if (!reopensPage(event, href, window.location)) return;
        event.preventDefault();
        window.scrollTo({ top: 0 });
        router.refresh();
      }}
    />
  );
}
