"use client";

import { Search } from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";

import { Spinner } from "@mcoc/ui/loader";

const DELAY_MS = 200;

/**
 * Name search that updates the URL while typing (from the first character), keeping the
 * other filters. It is still a GET form, so Enter works without JavaScript.
 */
export function SearchBox({
  defaultValue,
  label = "Search by name",
  openParam = "champion",
  hidden = {},
}: {
  defaultValue: string;
  /** Name and placeholder of the field. */
  label?: string;
  /** The parameter that opens the details: a new search closes them. */
  openParam?: string;
  /** Other filters to keep when the form is sent without script. */
  hidden?: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(defaultValue);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const input = useRef<HTMLInputElement>(null);

  function update(next: string) {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const query = next.trim();
      if (query) params.set("q", query);
      else params.delete("q");
      params.delete(openParam);
      const search = params.toString();
      startTransition(() => {
        router.replace(`${pathname}${search ? `?${search}` : ""}` as Route, { scroll: false });
      });
    }, DELAY_MS);
  }

  // The field takes text before the page is ready, and React never reports it: search for it now.
  const searchEarlyInput = useEffectEvent(() => {
    const typed = input.current?.value ?? defaultValue;
    if (typed !== defaultValue) update(typed);
  });
  useEffect(() => {
    searchEarlyInput();
    return () => clearTimeout(timer.current);
  }, []);

  return (
    <form
      role="search"
      action={pathname}
      className="flex"
      onSubmit={(event) => event.preventDefault()}
    >
      {Object.entries(hidden).map(
        ([name, kept]) => kept && <input key={name} type="hidden" name={name} value={kept} />,
      )}
      <label
        data-pending={pending || undefined}
        className="rounded-card border-line bg-surface text-fg-muted focus-within:border-accent-ink data-pending:border-accent-ink flex h-11 flex-1 items-center gap-2.5 border px-3.5"
      >
        {pending ? (
          <Spinner size={18} label="Searching" />
        ) : (
          <Search aria-hidden className="size-[18px]" />
        )}
        <span className="sr-only">{label}</span>
        <input
          ref={input}
          type="search"
          name="q"
          value={value}
          onChange={(event) => update(event.target.value)}
          placeholder={label}
          maxLength={60}
          autoComplete="off"
          className="text-body text-fg placeholder:text-fg-muted min-w-0 flex-1 bg-transparent outline-none"
        />
      </label>
    </form>
  );
}
