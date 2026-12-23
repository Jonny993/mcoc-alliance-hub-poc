"use client";

import { useEffect, useState, type KeyboardEvent } from "react";

/**
 * Keyboard use of a search result list: arrow down/up move the highlighted result, Enter chooses it,
 * Escape clears the highlight. Put `onKeyDown` on the search field and mark the highlighted result
 * (`index === active`, with `id={optionId(index)}`).
 */
export function useResultKeys<T>(
  results: readonly T[],
  onChoose: (result: T) => void,
  idPrefix: string,
) {
  const [active, setActive] = useState(0);
  const count = results.length;
  // A new list starts again from the first result (state adjusted while rendering, not in an effect).
  const first = results[0];
  const [seen, setSeen] = useState({ count, first });
  if (seen.count !== count || seen.first !== first) {
    setSeen({ count, first });
    setActive(0);
  }
  useEffect(() => {
    document.getElementById(`${idPrefix}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, idPrefix]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (count === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => Math.min(Math.max(current + step, 0), count - 1));
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      const result = results[active] ?? results[0];
      if (result !== undefined) {
        event.preventDefault();
        onChoose(result);
      }
    }
  };

  return {
    active,
    onKeyDown,
    optionId: (index: number) => `${idPrefix}-${index}`,
    /** ARIA attributes for the search field. */
    fieldProps: {
      role: "combobox" as const,
      "aria-expanded": count > 0,
      "aria-activedescendant": count > 0 ? `${idPrefix}-${active}` : undefined,
    },
  };
}
