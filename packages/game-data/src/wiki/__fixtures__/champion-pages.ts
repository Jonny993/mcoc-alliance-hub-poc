/**
 * Two consecutive API batches, trimmed from real responses of the MCOC Wiki
 * (generator=categorymembers on Category:Champion, December 2026).
 */
export const firstBatch = {
  batchcomplete: true,
  continue: {
    gcmcontinue: "page|4341505441494e20414d4552494341|9081",
    continue: "gcmcontinue||",
  },
  query: {
    pages: [
      {
        pageid: 2223,
        ns: 0,
        title: "Black Bolt",
        thumbnail: {
          source:
            "https://static.wikia.nocookie.net/marvel-contestofchampions/images/x/xx/Black_Bolt_portrait.png/revision/latest/scale-to-width-down/256",
          width: 256,
          height: 256,
        },
        categories: [
          { ns: 14, title: "Category:Cosmic" },
          { ns: 14, title: "Category:Tier 6" },
        ],
      },
      {
        pageid: 2263,
        ns: 0,
        title: "Black Panther",
        categories: [
          { ns: 14, title: "Category:Skill" },
          { ns: 14, title: "Category:Tier 6" },
          { ns: 14, title: "Category:Tier 7" },
        ],
      },
      {
        pageid: 2311,
        ns: 0,
        title: "Adaptoid",
        categories: [
          { ns: 14, title: "Category:Cosmic" },
          { ns: 14, title: "Category:Mutant" },
          { ns: 14, title: "Category:Mystic" },
          { ns: 14, title: "Category:Science" },
          { ns: 14, title: "Category:Skill" },
          { ns: 14, title: "Category:Tech" },
          { ns: 14, title: "Category:Unplayable" },
        ],
      },
      {
        pageid: 5384,
        ns: 0,
        title: "Boltagon the Accuser",
        categories: [
          { ns: 14, title: "Category:Cosmic" },
          { ns: 14, title: "Category:Unplayable" },
        ],
      },
      {
        pageid: 5317,
        ns: 0,
        title: "Captain America (Infinity War)",
        categories: [
          { ns: 14, title: "Category:Science" },
          { ns: 14, title: "Category:Tier 6" },
        ],
      },
    ],
  },
};

export const secondBatch = {
  batchcomplete: true,
  query: {
    pages: [
      // Same page as in the first batch: its remaining categories arrive late.
      {
        pageid: 5317,
        ns: 0,
        title: "Captain America (Infinity War)",
        categories: [{ ns: 14, title: "Category:Tier 7" }],
      },
      {
        pageid: 13624,
        ns: 0,
        title: "Doombot (Cosmic)",
        categories: [
          { ns: 14, title: "Category:Cosmic" },
          { ns: 14, title: "Category:Trophy Champion" },
        ],
      },
      {
        pageid: 2316,
        ns: 0,
        title: "Thanos",
        categories: [
          { ns: 14, title: "Category:Cosmic" },
          { ns: 14, title: "Category:Tier 6" },
          { ns: 14, title: "Category:Trophy Champion" },
        ],
      },
      { pageid: 7000, ns: 0, title: "Quake", categories: [{ ns: 14, title: "Category:Science" }] },
      { pageid: 99999, ns: 0, title: "Champion", categories: [] },
    ],
  },
};
