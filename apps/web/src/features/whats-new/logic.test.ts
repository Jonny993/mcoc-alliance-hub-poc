import { describe, expect, it } from "vitest";

import { entryDate, latestFor, whatsNewFlag } from "./logic";
import { releases, type WhatsNewEntry } from "./releases";

const entry = (items: WhatsNewEntry["items"]): WhatsNewEntry[] => [
  { id: "2027-02-01", intro: "Hi", items },
];

describe("what's new", () => {
  it("names the day of an entry whether its id is a day or a moment", () => {
    expect(entryDate("2027-01-02")).toBe("2 Jan 2027");
    expect(entryDate("2027-01-02T17:15")).toBe("2 Jan 2027");
  });

  it("has entries that are newest first, unique and not empty", () => {
    const ids = releases.map((release) => release.id);
    expect(ids).toEqual([...ids].sort().reverse());
    expect(new Set(ids).size).toBe(ids.length);
    for (const release of releases) {
      expect(release.id).toMatch(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/);
      expect(release.items.length).toBeGreaterThan(0);
    }
  });

  it("keeps officer-only items away from members", () => {
    const all = entry([
      { icon: "plan", title: "Plan", text: "Only officers", officers: true },
      { icon: "video", title: "Videos", text: "For all" },
    ]);
    expect(latestFor(false, all)?.items.map((item) => item.title)).toEqual(["Videos"]);
    expect(latestFor(true, all)?.items).toHaveLength(2);
  });

  it("says nothing to a member when every item is for officers", () => {
    const all = entry([{ icon: "plan", title: "Plan", text: "Only officers", officers: true }]);
    expect(latestFor(false, all)).toBeNull();
  });

  it("names the flag and the day", () => {
    expect(whatsNewFlag("2027-01-02")).toBe("whats-new:2027-01-02");
    expect(entryDate("2027-01-02")).toBe("2 Jan 2027");
  });
});
