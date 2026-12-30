import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ChampionRowHeader } from "./champion-row";
import { ChampionSearch } from "./champion-search";

function Search({ onEnterText }: { onEnterText: (text: string) => boolean }) {
  const [query, setQuery] = useState("");
  return (
    <ChampionSearch<string>
      label="Search"
      placeholder="Search"
      listLabel="Results"
      query={query}
      onQueryChange={setQuery}
      results={[]}
      resultKey={(name) => name}
      row={(name) => ({
        champion: { name, championClass: "tech", portraitUrl: "", imageUrl: null },
      })}
      onPick={() => undefined}
      onEnterText={onEnterText}
      empty="Nothing"
    />
  );
}

describe("ChampionSearch and Enter", () => {
  it("hands over a whole text and empties the search, without submitting the form", async () => {
    const submit = vi.fn();
    const onEnterText = vi.fn((text: string) => text.includes(","));
    render(
      <form onSubmit={submit}>
        <Search onEnterText={onEnterText} />
        <button type="submit">Save</button>
      </form>,
    );
    const field = screen.getByRole("combobox");
    await userEvent.type(field, "Hulk, Storm{Enter}");
    expect(onEnterText).toHaveBeenCalledWith("Hulk, Storm");
    expect(field).toHaveValue("");
    await userEvent.type(field, "zzz{Enter}");
    expect(field).toHaveValue("zzz");
    expect(submit).not.toHaveBeenCalled();
  });
});

describe("ChampionSearch groups and disabled results", () => {
  it("shows a header per group and does not pick a disabled result", async () => {
    const onPick = vi.fn();
    function Grouped() {
      const [query, setQuery] = useState("");
      const results = [
        { champion: "Hulk", player: "Ana", full: false },
        { champion: "Hulk", player: "Bob", full: true },
      ];
      return (
        <ChampionSearch<(typeof results)[number]>
          label="Search"
          placeholder="Search"
          listLabel="Results"
          query={query}
          onQueryChange={setQuery}
          results={results}
          resultKey={(r) => r.player}
          groupHeader={(r, previous) =>
            previous?.champion === r.champion ? undefined : <p>Group {r.champion}</p>
          }
          isDisabled={(r) => r.full}
          row={(r) => ({
            champion: { name: r.player, championClass: "tech", portraitUrl: "", imageUrl: null },
          })}
          onPick={onPick}
          empty="Nothing"
        />
      );
    }
    render(<Grouped />);
    await userEvent.type(screen.getByRole("combobox"), "hulk");
    expect(screen.getAllByText("Group Hulk")).toHaveLength(1);
    await userEvent.click(screen.getByRole("option", { name: /Bob/ }));
    expect(onPick).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("option", { name: /Ana/ }));
    expect(onPick).toHaveBeenCalledTimes(1);
  });
});

describe("ChampionSearch with a tappable header", () => {
  it("lists a group without rows and lets its header be chosen on its own", async () => {
    const onHeader = vi.fn();
    const onPick = vi.fn();
    function Grouped() {
      const [query, setQuery] = useState("");
      const results = [
        { champion: "Hulk", player: undefined },
        { champion: "Storm", player: "Ana" },
      ];
      const champion = (name: string) => ({
        name,
        championClass: "tech" as const,
        portraitUrl: "",
        imageUrl: null,
      });
      return (
        <ChampionSearch<(typeof results)[number]>
          label="Search"
          placeholder="Search"
          listLabel="Results"
          query={query}
          onQueryChange={setQuery}
          results={results}
          resultKey={(r) => r.champion}
          groupHeader={(r) => (
            <ChampionRowHeader
              champion={champion(r.champion)}
              onClick={() => onHeader(r.champion)}
            />
          )}
          row={(r) => (r.player ? { champion: champion(r.player) } : undefined)}
          onPick={onPick}
          empty="Nothing"
        />
      );
    }
    render(<Grouped />);
    await userEvent.type(screen.getByRole("combobox"), "a");
    // Only the player has a row; the champion nobody can bring has just its header.
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: /Hulk/ }));
    expect(onHeader).toHaveBeenCalledWith("Hulk");
    expect(onPick).not.toHaveBeenCalled();
  });
});

describe("ChampionSearch selectText", () => {
  it("selects the text it opens with, so typing replaces it", async () => {
    render(
      <ChampionSearch<string>
        label="Search"
        placeholder="Search"
        listLabel="Results"
        query="Silk"
        onQueryChange={() => undefined}
        results={[]}
        resultKey={(name) => name}
        row={() => undefined}
        onPick={() => undefined}
        empty="Nothing"
        autoFocus
        selectText
      />,
    );
    const field = screen.getByRole("combobox") as HTMLInputElement;
    expect(field).toHaveFocus();
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4]);
  });
});
