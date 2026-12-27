import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { RelicCard } from "./relic-card";
import { EffectList, RelicGrowth, RelicRanks } from "./relic-details";

const stats = [
  {
    name: "Armor",
    role: "Main stat",
    values: [
      { side: "Attacker", min: 8, max: 12 },
      { side: "Defender", min: 12, max: 18 },
    ],
  },
];

describe("RelicGrowth", () => {
  it("switches side and works the signature bonus into the values", async () => {
    render(
      <RelicGrowth
        stats={stats}
        signatureBonus={Array.from({ length: 201 }, (_, l) => l * 0.375)}
      />,
    );
    expect(screen.getByText("+8–12%")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Defender" }));
    expect(screen.getByText("+12–18%")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("slider", { name: "Signature level" }), {
      target: { value: "200" },
    });
    expect(screen.getByText("+75%")).toBeInTheDocument();
    expect(screen.getByText("+21–31.5%")).toBeInTheDocument();
    expect(screen.getByText("Estimate")).toBeInTheDocument();
  });

  it("has no slider without a signature bonus", () => {
    render(<RelicGrowth stats={stats} signatureBonus={null} />);
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});

describe("RelicRanks", () => {
  it("shows what each step adds, and says what is not known", () => {
    render(
      <RelicRanks
        ranks={[
          { stars: 6, rank: 3, value: 2000 },
          { stars: 6, rank: 4, value: 2264 },
          { stars: 6, rank: 5, value: null },
        ]}
      />,
    );
    expect(screen.getByText("+264")).toBeInTheDocument();
    expect(screen.getByText("Not known yet")).toBeInTheDocument();
  });

  it("is empty when nothing is known", () => {
    const { container } = render(<RelicRanks ranks={[{ stars: 6, rank: 3, value: null }]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("EffectList", () => {
  it("keeps the text in sight", () => {
    render(
      <EffectList effects={[{ name: "Clobber", description: "Extra burst.", note: "2 of 3" }]} />,
    );
    expect(screen.getByText("Extra burst.")).toBeVisible();
    expect(screen.getByText("2 of 3")).toBeVisible();
  });
});

describe("RelicCard", () => {
  it("says when the prestige is not known and when it is open to every class", () => {
    render(<RelicCard name="Helper" championClass={null} type="Statcast" champions={1} />);
    expect(screen.getByText("PI unknown")).toBeInTheDocument();
    expect(screen.getByText("Statcast · all classes")).toBeInTheDocument();
  });
});
