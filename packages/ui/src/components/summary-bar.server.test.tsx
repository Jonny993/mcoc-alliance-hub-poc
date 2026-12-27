// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SummaryBar } from "./summary-bar";

describe("SummaryBar", () => {
  it("renders the label, the figure, the note and the count", () => {
    const html = renderToString(
      <SummaryBar
        label="Prestige"
        value="37.230"
        note="4 without data"
        count={55}
        countLabel="Champions"
      />,
    );
    expect(html).toContain("Prestige");
    expect(html).toContain("37.230");
    expect(html).toContain("4 without data");
    expect(html).toContain(">55<");
    expect(html).toContain(">Champions<");
    expect(html).toContain('data-slot="summary-bar"');
  });

  it("leaves out the note and the count when there are none", () => {
    const html = renderToString(<SummaryBar label="Prestige" value="0" />);
    expect(html).not.toContain("ml-auto");
  });

  it("is pushed to the bottom when the content is shorter than the screen", () => {
    const html = renderToString(<SummaryBar label="Prestige" value="0" />);
    expect(html).toContain("mt-auto");
  });
});
