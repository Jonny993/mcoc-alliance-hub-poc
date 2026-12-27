import { describe, expect, it } from "vitest";

import { nextState } from "./back-state";

const push = { replace: false, samePage: false, followed: false };

describe("nextState", () => {
  it("starts the way back on a followed link only", () => {
    expect(nextState({}, { ...push, followed: true })).toEqual({ mcocBack: 1 });
    expect(nextState({}, push)).toEqual({});
  });

  it("counts the steps made on the page reached", () => {
    expect(nextState({ mcocBack: 1 }, { ...push, samePage: true })).toEqual({ mcocBack: 2 });
    expect(nextState({ mcocHome: true }, { ...push, samePage: true })).toEqual({ mcocHome: true });
  });

  it("forgets it when the person goes elsewhere", () => {
    expect(nextState({ mcocBack: 2 }, push).mcocBack).toBeUndefined();
  });

  it("keeps a replaced entry as it was", () => {
    const state = { mcocBack: 1, mcocScroll: { key: "champion:hulk", top: 40 } };
    expect(nextState(state, { ...push, replace: true })).toMatchObject(state);
  });
});
