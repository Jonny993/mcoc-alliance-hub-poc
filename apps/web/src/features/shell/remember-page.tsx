"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { LAST_PAGE_COOKIE, lastPage } from "@/features/alliance/last-page";
import { ALLIANCE_COOKIE } from "@/features/alliance/slug";

const oneYear = 60 * 60 * 24 * 365;

/**
 * Remembers where the person is, to reopen the app there. Done in the browser because only real
 * visits count: the server also sees the links the router loads ahead of time.
 */
export function RememberPage() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  useEffect(() => {
    const page = lastPage(query ? `${pathname}?${query}` : pathname);
    if (!page) return;
    const options = `path=/; max-age=${oneYear}; samesite=lax`;
    document.cookie = `${ALLIANCE_COOKIE}=${pathname.split("/")[1]}; ${options}`;
    document.cookie = `${LAST_PAGE_COOKIE}=${encodeURIComponent(page)}; ${options}`;
  }, [pathname, query]);
  return null;
}
