// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { ColorGroup } from "./color-group";

afterEach(cleanup);

describe("ColorGroup", () => {
  it("shows its rows and folds them to the header", async () => {
    render(
      <ul>
        <ColorGroup color="red" label="One person · 2 players">
          <li>First</li>
          <li>Second</li>
        </ColorGroup>
      </ul>,
    );
    expect(screen.getByText("Second")).toBeDefined();
    await userEvent.click(screen.getByRole("button", { name: /One person/ }));
    expect(screen.queryByText("Second")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /One person/ }));
    expect(screen.getByText("First")).toBeDefined();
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
