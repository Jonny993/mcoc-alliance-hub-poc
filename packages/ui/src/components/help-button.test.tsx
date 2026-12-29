// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { HelpButton } from "./help-button";

afterEach(cleanup);

describe("HelpButton", () => {
  it("is a link called Help to the part of the guide", () => {
    render(<HelpButton href="/guide?topic=war" />);
    expect(screen.getByRole("link", { name: "Help" }).getAttribute("href")).toBe(
      "/guide?topic=war",
    );
  });
});
