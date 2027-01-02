import { describe, expect, it, vi } from "vitest";

import { isRouteLoading, setRouteLoading, subscribeRouteLoading } from "./route-loading-state";

describe("route loading state", () => {
  it("tells the listeners when the loader comes and goes", () => {
    const seen: boolean[] = [];
    const unsubscribe = subscribeRouteLoading(() => seen.push(isRouteLoading()));
    setRouteLoading(true);
    setRouteLoading(false);
    unsubscribe();
    setRouteLoading(true);
    setRouteLoading(false);
    expect(seen).toEqual([true, false]);
  });

  it("stays on while any loader is on screen", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeRouteLoading(listener);
    setRouteLoading(true);
    setRouteLoading(true);
    setRouteLoading(false);
    expect(isRouteLoading()).toBe(true);
    setRouteLoading(false);
    expect(isRouteLoading()).toBe(false);
    unsubscribe();
  });
});
