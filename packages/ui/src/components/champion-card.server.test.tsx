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
});
