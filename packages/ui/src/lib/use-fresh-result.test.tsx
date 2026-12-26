import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useFreshResult } from "./use-fresh-result";

const initial = { ok: false };
const refused = { ok: false, message: "Already there." };

describe("useFreshResult", () => {
  it("shows the result while the dialog is open and forgets it once closed", () => {
    const { result, rerender } = renderHook(
      ({ value, open }) => useFreshResult(value, open, initial),
      { initialProps: { value: initial as typeof refused | typeof initial, open: true } },
    );
    rerender({ value: refused, open: true });
    expect(result.current).toBe(refused);
    rerender({ value: refused, open: false });
    rerender({ value: refused, open: true });
    expect(result.current).toBe(initial);
  });

  it("shows the next refusal after reopening", () => {
    const next = { ...refused };
    const { result, rerender } = renderHook(
      ({ value, open }) => useFreshResult(value, open, initial),
      { initialProps: { value: refused as typeof refused | typeof initial, open: false } },
    );
    rerender({ value: next, open: true });
    expect(result.current).toBe(next);
  });
});
