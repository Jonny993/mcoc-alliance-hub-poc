import { render, screen } from "@testing-library/react";
import { Map, Shield } from "lucide-react";
import { describe, expect, it } from "vitest";

import { BottomNav, NavRail, Sidebar, type NavGroup } from "./app-nav";
import { Avatar, initialsOf } from "./avatar";
import { Badge, CountBadge, SeasonBadge } from "./badge";
import { PageTitle } from "./page-title";

const groups: NavGroup[] = [
  {
    label: "War",
    items: [
      { id: "war", href: "/war", label: "War plan", shortLabel: "War", icon: Map },
      { id: "defense", href: "/defense", label: "Defense", icon: Shield },
    ],
  },
];

describe("navigation", () => {
  it("marks the current item with aria-current", () => {
    render(<BottomNav items={groups[0]!.items} current="defense" />);
    expect(screen.getByRole("link", { name: "Defense" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "War" })).not.toHaveAttribute("aria-current");
  });

  it("uses short labels on the rail and full labels in the sidebar", () => {
    const { unmount } = render(<NavRail groups={groups} current="war" />);
    expect(screen.getByRole("link", { name: "War" })).toHaveAttribute("href", "/war");
    unmount();
    render(<Sidebar groups={groups} current="war" />);
    expect(screen.getByRole("link", { name: "War plan" })).toBeInTheDocument();
    expect(screen.getByText("War", { selector: "span" })).toBeInTheDocument();
  });

  it("renders links with a custom component", () => {
    function FakeLink(props: { href: string; children?: React.ReactNode }) {
      return <a data-testid="fake" {...props} />;
    }
    render(<BottomNav items={groups[0]!.items} linkAs={FakeLink} />);
    expect(screen.getAllByTestId("fake")).toHaveLength(2);
  });
});

describe("counts", () => {
  it("says on a menu entry how many things need attention", () => {
    const item = { ...groups[0]!.items[0]!, badge: { count: 2, label: "waiting" } };
    render(<BottomNav items={[item, groups[0]!.items[1]!]} />);
    expect(screen.getByRole("link", { name: "War, 2 waiting" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Defense" })).toBeInTheDocument();
  });

  it("shows nothing for zero and stops at 99", () => {
    const { container, rerender } = render(<CountBadge count={0} label="new" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<CountBadge count={120} label="new" />);
    expect(screen.getByText("99+")).toBeInTheDocument();
  });
});

describe("avatar", () => {
  it("shows two initials", () => {
    expect(initialsOf("Dark Evil")).toBe("DE");
    expect(initialsOf("Xawhi")).toBe("XA");
    render(<Avatar name="IlJoo Player" round />);
    expect(screen.getByText("IP")).toHaveClass("rounded-pill");
  });
});

describe("badges and title", () => {
  it("renders the season badge", () => {
    render(
      <>
        <SeasonBadge />
        <SeasonBadge inSeason />
        <Badge tone="outline">Leader</Badge>
      </>,
    );
    expect(screen.getByText("Off season")).toBeInTheDocument();
    expect(screen.getByText("Season")).toBeInTheDocument();
    expect(screen.getByText("Leader")).toHaveClass("border-accent-ink");
  });

  it("renders a level-one heading", () => {
    render(<PageTitle>War plan</PageTitle>);
    expect(screen.getByRole("heading", { level: 1, name: "War plan" })).toBeInTheDocument();
  });
});
