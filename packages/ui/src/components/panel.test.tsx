import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ChampionSearch } from "./champion-search";
import { ConfirmDialog } from "./confirm-dialog";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "./panel";

const champions = ["Abomination", "Absorbing Man", "Hercules"].map((name, id) => ({
  id,
  name,
  championClass: "science" as const,
  portraitUrl: "",
  imageUrl: null,
}));

function Search({
  onPick = () => undefined,
  ...props
}: {
  onPick?: (name: string) => void;
  autoFocus?: boolean;
  keepFocus?: boolean;
  busy?: boolean;
}) {
  const [query, setQuery] = useState("");
  return (
    <ChampionSearch
      label="Search champion"
      placeholder="Search champion"
      listLabel="Champions"
      query={query}
      onQueryChange={setQuery}
      results={champions.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()))}
      resultKey={(c) => c.id}
      row={(champion) => ({ champion, detail: "7★" })}
      onPick={(c) => onPick(c.name)}
      empty="No champion found."
      idle={<p>Recent</p>}
      {...props}
    />
  );
}

describe("Panel", () => {
  const panel = (onClose: () => void, autoFocus: boolean) => (
    <Panel onClose={onClose}>
      <PanelHeader title="Node 12" aside="3/50" />
      <PanelBody>
        <Search autoFocus={autoFocus} />
      </PanelBody>
      <PanelFooter message={<p role="alert">Could not save</p>}>
        <button type="button">Save</button>
      </PanelFooter>
    </Panel>
  );

  it("is labelled by its title and asks to close with the X and Escape", async () => {
    const onClose = vi.fn();
    render(panel(onClose, false));
    expect(screen.getByRole("dialog", { name: "Node 12" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("focuses the search only when asked, otherwise the panel itself", () => {
    const { unmount } = render(panel(() => undefined, false));
    expect(screen.getByRole("dialog")).toHaveFocus();
    unmount();
    render(panel(() => undefined, true));
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("freezes the page behind it and releases it when it closes", () => {
    window.scrollTo = vi.fn() as typeof window.scrollTo;
    const { unmount } = render(panel(() => undefined, false));
    expect(document.body.style.position).toBe("fixed");
    unmount();
    expect(document.body.style.position).toBe("");
  });
});

describe("ChampionSearch", () => {
  it("lists results only while something is typed and closes the list on a pick", async () => {
    const onPick = vi.fn();
    render(<Search onPick={onPick} />);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByText("Recent")).toBeInTheDocument();
    const field = screen.getByRole("combobox", { name: "Search champion" });
    await userEvent.type(field, "ab");
    expect(screen.getAllByRole("option")).toHaveLength(2);
    await userEvent.click(screen.getByRole("option", { name: /Absorbing Man/ }));
    expect(onPick).toHaveBeenCalledWith("Absorbing Man");
    expect(field).toHaveValue("");
    expect(field).not.toHaveFocus();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("chooses with the arrow keys and Enter, and can keep the focus", async () => {
    const onPick = vi.fn();
    render(<Search onPick={onPick} keepFocus />);
    const field = screen.getByRole("combobox");
    await userEvent.type(field, "ab{ArrowDown}{Enter}");
    expect(onPick).toHaveBeenCalledWith("Absorbing Man");
    expect(field).toHaveFocus();
  });

  it("says when nothing matches", async () => {
    render(<Search />);
    await userEvent.type(screen.getByRole("combobox"), "zzz");
    expect(screen.getByRole("status")).toHaveTextContent("No champion found.");
  });

  it("does not choose while a pick is being saved, and keeps what was typed", async () => {
    const onPick = vi.fn();
    render(<Search onPick={onPick} busy />);
    const field = screen.getByRole("combobox");
    await userEvent.type(field, "ab{Enter}");
    expect(onPick).not.toHaveBeenCalled();
    expect(field).toHaveValue("ab");
  });
});

describe("ConfirmDialog", () => {
  it("closes and goes ahead, or just closes", async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Clear node 12?"
        description="Everything on it is removed."
        confirmLabel="Clear"
        onConfirm={onConfirm}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
