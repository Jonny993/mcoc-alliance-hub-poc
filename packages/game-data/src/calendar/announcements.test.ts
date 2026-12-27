import { describe, expect, it } from "vitest";

import { parseAnnouncement, planCalendar } from "./announcements";

const post = {
  slug: "alliance-war-season-72",
  link: "https://example.test/72",
  content: {
    rendered: `<h2>Timeline</h2><p><strong>Wednesday, December 16th, 2026</strong></p>
<ul><li>Pre-Season 72 kicks off</li></ul><p><strong>Friday, January 8th, 2027</strong></p>
<ul><li>Season 72 kicks off</li></ul><h2>Timing Information</h2>
<p>Season 72 will end on February 3rd (no change).</p>`,
  },
};

describe("Kabam announcements", () => {
  it("reads the off season and the season of a post", () => {
    expect(parseAnnouncement(post)).toEqual([
      {
        number: 71,
        kind: "off_season",
        startsOn: "2026-12-16",
        endsOn: "2027-01-08",
        sourceUrl: post.link,
      },
      {
        number: 72,
        kind: "season",
        startsOn: "2027-01-08",
        endsOn: "2027-02-03",
        sourceUrl: post.link,
      },
    ]);
  });

  it("ignores other posts", () => {
    expect(parseAnnouncement({ ...post, slug: "alliance-war-trial-seasons" })).toEqual([]);
  });

  it("fills the calendar ahead with estimates and keeps what was typed", () => {
    const writes = planCalendar(
      [
        {
          number: 71,
          kind: "off_season",
          startsOn: "2026-12-15",
          endsOn: "2027-01-08",
          source: "manual",
        },
      ],
      parseAnnouncement(post),
      "2027-02-10",
    );
    expect(writes.map((p) => [p.number, p.kind, p.source, p.startsOn])).toEqual([
      [72, "season", "kabam", "2027-01-08"],
      [72, "off_season", "estimated", "2027-02-03"],
    ]);
  });
});
