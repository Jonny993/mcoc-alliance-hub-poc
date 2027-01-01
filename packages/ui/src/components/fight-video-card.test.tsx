// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FightVideoCard } from "./fight-video-card";

afterEach(cleanup);

const props = {
  counter: { name: "Hulkling", championClass: "cosmic" as const },
  defender: { name: "Doctor Strange", championClass: "mystic" as const },
  embedSrc: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  watchHref: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  note: "Bait the heavy.",
};

describe("FightVideoCard", () => {
  it("loads nothing from YouTube until it is tapped", () => {
    const { container } = render(<FightVideoCard {...props} />);
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Play Hulkling vs Doctor Strange/ }));
    const frame = container.querySelector("iframe");
    expect(frame?.getAttribute("src")).toBe(props.embedSrc);
    expect(frame?.hasAttribute("allowfullscreen")).toBe(true);
  });

  it("shows the note and a link to YouTube", () => {
    render(<FightVideoCard {...props} />);
    expect(screen.getByText("Bait the heavy.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open on YouTube" }).getAttribute("href")).toBe(
      props.watchHref,
    );
  });
});
