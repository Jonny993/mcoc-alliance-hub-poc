import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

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
