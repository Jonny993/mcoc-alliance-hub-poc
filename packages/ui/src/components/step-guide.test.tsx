import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { GuideImage, StepGuide } from "./step-guide";

const steps = [
  { title: "Open the menu", body: "Top right." },
  { title: "Tap Install", media: <img src="data:," alt="Install button" /> },
];

describe("StepGuide", () => {
  it("lists every step in order", () => {
    render(<StepGuide steps={steps} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByAltText("Install button")).toBeInTheDocument();
  });

  it("pages through the steps and reports the end", async () => {
    const onDone = vi.fn();
    render(<StepGuide layout="pages" steps={steps} onDone={onDone} doneLabel="Done" />);
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
    expect(screen.queryByText("Tap Install")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 2")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("draws an arrow over a picture", () => {
    const { container } = render(
      <GuideImage
        src="data:,"
        alt="Map"
        arrow={{
          viewBox: [0, 0, 100, 50],
          points: [
            [10, 10],
            [90, 40],
          ],
        }}
      />,
    );
    expect(container.querySelector("svg path[d='M10 10 L90 40']")).not.toBeNull();
  });
});
