import { describe, expect, it } from "vitest";

import { quickFillSteps } from "./content";

describe("quickFillSteps", () => {
  it("has one step that shows the order of the nodes", () => {
    expect(quickFillSteps.filter((step) => step.route)).toHaveLength(1);
  });
});
