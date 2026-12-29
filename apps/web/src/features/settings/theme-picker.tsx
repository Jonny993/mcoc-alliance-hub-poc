"use client";

import { Check } from "lucide-react";
import { useSyncExternalStore } from "react";

import { useHydrated } from "@mcoc/ui/lib/use-hydrated";
import { themes } from "@mcoc/ui/themes";

import { getServerTheme, getTheme, setTheme, subscribeTheme } from "./theme-store";

/** Six themes, stored per device. Applies the choice to `<html data-theme>` at once. */
export function ThemePicker() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  // A tap before the page is ready would check a theme without applying it.
  const hydrated = useHydrated();
  return (
    <fieldset disabled={!hydrated} className="flex flex-col gap-3" data-tour="theme-picker">
      <legend className="text-overline text-fg-muted mb-3 uppercase">Theme</legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {themes.map((option) => {
          const selected = option.id === theme;
          return (
            <label
              key={option.id}
              data-theme={option.id}
              className="rounded-card border-line bg-bg text-fg has-[:checked]:border-accent-ink has-[:focus-visible]:outline-accent-ink relative flex cursor-pointer flex-col gap-3 border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
            >
              <input
                type="radio"
                name="theme"
                value={option.id}
                checked={selected}
                onChange={() => setTheme(option.id)}
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-2">
                <span className="heading text-[13px] font-bold">{option.name}</span>
                {selected && <Check aria-hidden className="text-accent-ink size-4" />}
              </span>
              <span className="flex items-center gap-2" aria-hidden>
                <span className="border-line bg-surface h-8 flex-1 rounded-md border" />
                <span className="bg-accent h-8 w-12 rounded-md" />
                <span className="bg-class-cosmic size-3 rounded-[3px]" />
                <span className="bg-class-mutant size-3 rounded-[3px]" />
                <span className="bg-class-mystic size-3 rounded-[3px]" />
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
