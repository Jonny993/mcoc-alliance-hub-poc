// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ChampionCard } from "./champion-card";

describe("ChampionCard on the server", () => {
  it("renders without client-only props, portrait above the initials", () => {
    const html = renderToString(
      <ChampionCard
        name="Jean Grey"
        championClass="mutant"
        imageUrl="https://example.test/jean.png"
      />,
    );
    expect(html).toContain('src="https://example.test/jean.png"');
    expect(html).not.toMatch(/onerror/i);
    expect(html.indexOf(">JG<")).toBeLessThan(html.indexOf("<img"));
  });

  it("shows the value at the end of the second line", () => {
    const html = renderToString(
      <ChampionCard name="Jean Grey" championClass="mutant" subtitle="Sig 200" value="40.600" />,
    );
    expect(html).toContain("40.600");
    expect(html.indexOf("Sig 200")).toBeLessThan(html.indexOf("40.600"));
  });
});
