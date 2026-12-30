// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ColorGroup } from "./color-group";

afterEach(cleanup);

describe("ColorGroup", () => {
  it("shows its label and all its rows", () => {
    render(
      <ul>
        <ColorGroup color="red" label="One person · 2 players">
          <li>First</li>
          <li>Second</li>
        </ColorGroup>
      </ul>,
    );
    expect(screen.getByText("One person · 2 players")).toBeDefined();
    expect(screen.getByText("First")).toBeDefined();
    expect(screen.getByText("Second")).toBeDefined();
  });

  it("keeps a note, such as a link, beside the label", () => {
    render(
      <ul>
        <ColorGroup color="red" label="One person" note={<a href="#x">+1 elsewhere</a>}>
          <li>First</li>
        </ColorGroup>
      </ul>,
    );
    expect(screen.getByRole("link", { name: "+1 elsewhere" })).toBeDefined();
  });
});
