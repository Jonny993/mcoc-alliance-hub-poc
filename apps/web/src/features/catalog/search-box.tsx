"use client";

import { Search } from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Spinner } from "@mcoc/ui/loader";

const DELAY_MS = 200;

/**
 * Name search that updates the URL while typing (from the first character), keeping the
 * other filters. It is still a GET form, so Enter works without JavaScript.
 */
export function SearchBox({
  defaultValue,
  championClass,
}: {
  defaultValue: string;
  championClass?: string | undefined;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(defaultValue);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function update(next: string) {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const query = next.trim();
      if (query) params.set("q", query);
      else params.delete("q");
      params.delete("champion");
      const search = params.toString();
      startTransition(() => {
        router.replace(`${pathname}${search ? `?${search}` : ""}` as Route, { scroll: false });
      });
    }, DELAY_MS);
  }

  return (
    <form
      role="search"
      action={pathname}
      className="flex"
      onSubmit={(event) => event.preventDefault()}
    >
      {championClass && <input type="hidden" name="class" value={championClass} />}
      <label
        data-pending={pending || undefined}
        className="rounded-card border-line bg-surface text-fg-muted focus-within:border-accent-ink data-pending:border-accent-ink flex h-11 flex-1 items-center gap-2.5 border px-3.5"
      >
        {pending ? (
          <Spinner size={18} label="Searching" />
        ) : (
          <Search aria-hidden className="size-[18px]" />
        )}
        <span className="sr-only">Search by name</span>
        <input
          type="search"
          name="q"
          value={value}
          onChange={(event) => update(event.target.value)}
          placeholder="Search by name"
          maxLength={60}
          autoComplete="off"
          className="text-body text-fg placeholder:text-fg-muted min-w-0 flex-1 bg-transparent outline-none"
        />
      </label>
    </form>
  );
}
