import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ChampionSearch } from "./champion-search";
import { focusField } from "../lib/focus-field";
import { ConfirmDialog } from "./confirm-dialog";
import { Dialog, DialogContent, DialogTitle } from "./dialog";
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

describe("Panel with an on-screen keyboard", () => {
  /** jsdom has no visual viewport: this one shrinks and grows back like the iPhone's. */
  const viewport = Object.assign(new EventTarget(), { height: 768, offsetTop: 0 });
  const resize = (height: number, offsetTop = 0) =>
    act(() => {
      Object.assign(viewport, { height, offsetTop });
      viewport.dispatchEvent(new Event("resize"));
    });
  const panel = (
    <Panel onClose={() => undefined}>
      <PanelHeader title="Node 12" />
      <PanelBody>
        <Search autoFocus />
      </PanelBody>
    </Panel>
  );

  beforeEach(() => {
    Object.assign(viewport, { height: 768, offsetTop: 0 });
    vi.stubGlobal("visualViewport", viewport);
    window.scrollTo = vi.fn() as typeof window.scrollTo;
  });
  afterEach(() => vi.unstubAllGlobals());

  it("fits above the keyboard and ignores the offset iOS leaves once it is closed", () => {
    render(panel);
    resize(400, 10);
    expect(screen.getByRole("dialog")).toHaveStyle({ top: "10px", height: "400px" });
    resize(744, 24);
    expect(screen.getByRole("dialog").style.top).toBe("");
  });

  it("releases the page only when the keyboard has gone", () => {
    const { unmount } = render(panel);
    resize(400);
    const field = screen.getByRole("combobox");
    const blurred = vi.fn();
    field.addEventListener("blur", blurred);
    unmount();
    expect(blurred).toHaveBeenCalled();
    expect(document.body.style.position).toBe("fixed");
    expect(window.scrollTo).not.toHaveBeenCalled();
    resize(768);
    expect(document.body.style.position).toBe("");
    expect(window.scrollTo).toHaveBeenCalledOnce();
  });

  it("focuses a tapped field itself, so iOS does not scroll to it", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(
      <Panel onClose={() => undefined}>
        <PanelHeader title="Node 12" />
        <PanelBody>
          <Search />
        </PanelBody>
      </Panel>,
    );
    const field = screen.getByRole("combobox");
    await userEvent.click(field);
    expect(field).toHaveFocus();
    expect(focus.mock.instances.at(-1)).toBe(field);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    await vi.waitFor(() => expect(field.style.transform).toBe(""));
    focus.mockRestore();
  });

  it("keeps the page frozen for a panel opened while the keyboard is closing", () => {
    const first = render(panel);
    resize(400);
    first.unmount();
    const second = render(panel);
    resize(768);
    expect(document.body.style.position).toBe("fixed");
    second.unmount();
    expect(document.body.style.position).toBe("");
    expect(window.scrollTo).toHaveBeenCalledOnce();
  });
});

describe("DialogContent", () => {
  const dialog = (
    <Dialog open>
      <DialogContent>
        <DialogTitle>Edit champion</DialogTitle>
        <select aria-label="Rarity" />
      </DialogContent>
    </Dialog>
  );
  afterEach(() => vi.unstubAllGlobals());

  it("does not open the first select or the keyboard on a touch screen", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(dialog);
    expect(screen.getByRole("dialog")).toHaveFocus();
  });

  it("focuses the field that asks for it on a touch screen", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Add member</DialogTitle>
          <input aria-label="Name" data-autofocus />
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("focuses the first field with a mouse", () => {
    render(dialog);
    expect(screen.getByLabelText("Rarity")).toHaveFocus();
  });
});

describe("focusField", () => {
  it("never leaves the field off screen, even when the first focus is refused", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<input aria-label="Name" />);
    const field = screen.getByLabelText("Name");
    vi.spyOn(field, "focus").mockImplementationOnce(() => undefined);
    focusField(field);
    focusField(field);
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    expect(field.style.transform).toBe("");
    vi.unstubAllGlobals();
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
