"use client";

import { useEffect, useId, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

import { cn } from "../lib/cn";
import { focusField } from "../lib/focus-field";
import { useResultKeys } from "../lib/use-result-keys";
import { ChampionRow, type ChampionRowContent } from "./champion-row";
import { SearchField } from "./input";

export interface ChampionSearchProps<T> {
  /** Accessible name of the field, for example "Search attacker". */
  label: string;
  placeholder: string;
  /** Accessible name of the result list, for example "Attackers". */
  listLabel: string;
  query: string;
  onQueryChange: (query: string) => void;
  /** What matches `query`, best first. The caller filters: rules differ from list to list. */
  results: readonly T[];
  resultKey: (result: T) => string | number;
  /** The row of a result; `undefined` lists only its group header (a champion nobody can bring). */
  row: (result: T) => ChampionRowContent | undefined;
  /**
   * Shown above a result when it starts a group (for example the champion over the players who own
   * it): return `undefined` for results that continue the previous group.
   */
  groupHeader?: (result: T, previous: T | undefined) => ReactNode;
  /** A result that is listed but cannot be chosen (it is skipped when tapped or with Enter). */
  isDisabled?: (result: T) => boolean;
  /** Called with the chosen result; the search is emptied, so the list closes. */
  onPick: (result: T) => void;
  /**
   * Enter, before the highlighted result is chosen: return true to take the whole text instead (a
   * list of names), and the search is emptied.
   */
  onEnterText?: (text: string) => boolean;
  /** Shown when something was typed and nothing matches. */
  empty: ReactNode;
  /** Shown under the field while nothing is typed, for example recent picks. */
  idle?: ReactNode;
  autoFocus?: boolean;
  /** With `autoFocus`, select the text already in the field: typing replaces it. */
  selectText?: boolean;
  /** Keep the field focused (and the phone keyboard open) after a pick, to choose one more. */
  keepFocus?: boolean;
  disabled?: boolean;
  /** A pick is being saved: results cannot be chosen, but the field keeps its focus and text. */
  busy?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}

/**
 * Search field with the champions that match below it: tap one, or use the arrow keys and Enter.
 * It has no scroll area of its own: the field sticks to the top of the panel body it sits in while
 * the results scroll under it.
 */
export function ChampionSearch<T>({
  label,
  placeholder,
  listLabel,
  query,
  onQueryChange,
  results,
  resultKey,
  row,
  groupHeader,
  isDisabled,
  onPick,
  onEnterText,
  empty,
  idle,
  autoFocus = false,
  selectText = false,
  keepFocus = false,
  disabled = false,
  busy = false,
  inputRef,
}: ChampionSearchProps<T>) {
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const ownInput = useRef<HTMLInputElement>(null);
  const input = inputRef ?? ownInput;
  const searching = query.trim() !== "";
  const shown = searching ? results : [];

  const pick = (result: T) => {
    if (busy || isDisabled?.(result)) return;
    onQueryChange("");
    onPick(result);
    if (keepFocus) {
      input.current?.focus();
      return;
    }
    // Done searching: a phone closes its keyboard, and the panel goes back to its top, where the
    // choice shows.
    input.current?.blur();
    const body = root.current?.closest("[data-slot=panel-body]");
    if (body) body.scrollTop = 0;
  };
  const keys = useResultKeys(shown, pick, listId);

  // Not the `autoFocus` attribute: the browser's own focus makes iOS move the panel.
  useLayoutEffect(() => {
    if (autoFocus && input.current) {
      focusField(input.current);
      if (selectText) input.current.select();
    }
    // Only when the search appears.
  }, []);

  // Typing brings the field to the top of the panel, so the first results are in sight.
  useEffect(() => {
    if (searching) root.current?.scrollIntoView({ block: "start" });
  }, [query, searching]);

  return (
    <div
      ref={root}
      data-slot="champion-search"
      data-autofocus={autoFocus || undefined}
      className="flex flex-col gap-2"
    >
      <div className="bg-surface sticky top-0 z-10">
        <SearchField
          ref={input}
          aria-label={label}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="done"
          disabled={disabled}
          value={query}
          {...keys.fieldProps}
          aria-controls={listId}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              // The search never submits the form around it.
              event.preventDefault();
              if (onEnterText?.(query)) {
                onQueryChange("");
                return;
              }
            }
            keys.onKeyDown(event);
          }}
          onChange={(event) => onQueryChange(event.target.value)}
          // 16px: iOS zooms into smaller fields.
          className="[&_input]:text-[16px]"
        />
      </div>
      {shown.length > 0 && (
        <ul id={listId} role="listbox" aria-label={listLabel} className="flex flex-col">
          {shown.map((result, index) => {
            const header = groupHeader?.(result, shown[index - 1]);
            const content = row(result);
            const unavailable = isDisabled?.(result) ?? false;
            return (
              <li key={resultKey(result)} role="presentation">
                {header}
                {content && (
                  <ChampionRow
                    {...content}
                    role="option"
                    id={keys.optionId(index)}
                    aria-selected={index === keys.active}
                    aria-disabled={unavailable || undefined}
                    tabIndex={-1}
                    disabled={disabled || busy}
                    // Clear of the field above when the arrow keys scroll back up.
                    className={cn(
                      "scroll-mt-14",
                      unavailable &&
                        "border-line cursor-default border border-dashed bg-transparent opacity-50 hover:bg-transparent",
                    )}
                    // The field keeps the focus while a result is tapped: no keyboard flicker.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(result)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {searching && shown.length === 0 && (
        <p role="status" className="text-small text-fg-muted px-2 py-2">
          {empty}
        </p>
      )}
      {!searching && idle}
    </div>
  );
}
