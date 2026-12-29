"use client";

import { Pagination } from "@mcoc/ui/pagination";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { pageSizes } from "./sizes";

/** The page numbers under the log: a change loads the page again with the new address. */
export function ActivityPager({
  page,
  pages,
  total,
  size,
}: {
  page: number;
  pages: number;
  total: number;
  size: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();
  const go = (change: Record<string, string | undefined>) => {
    const next = new URLSearchParams(search.toString());
    for (const [key, value] of Object.entries(change)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    startTransition(() => router.replace(`${pathname}?${next.toString()}` as Route));
  };
  return (
    <Pagination
      page={page}
      pageCount={pages}
      total={total}
      pageSize={size}
      pageSizes={pageSizes}
      disabled={pending}
      onPageChange={(next) => go({ page: next > 0 ? String(next) : undefined })}
      onPageSizeChange={(next) => go({ size: String(next), page: undefined })}
    />
  );
}
