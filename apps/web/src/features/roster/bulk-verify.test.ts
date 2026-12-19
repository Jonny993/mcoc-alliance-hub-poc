import { describe, expect, it } from "vitest";

import { planBulkVerify, type VerifiableEntry } from "./bulk-verify";

const entry = (id: number, stars: number, rank: boolean, signature: boolean): VerifiableEntry => ({
  id,
  stars,
  rankEstimated: rank,
  signatureEstimated: signature,
});

describe("planBulkVerify", () => {
  const entries = [entry(1, 7, true, true), entry(2, 7, true, false), entry(3, 4, false, true)];

  it("sets a rank only on the entries whose rank is a guess", () => {
    expect(planBulkVerify(entries, { rank: 5, confirm: false })).toEqual([
      { ids: [1, 2], rank: 5, signature: undefined, clearRank: true, clearSignature: false },
    ]);
  });

  it("lowers a value to the maximum of each rarity", () => {
    const changes = planBulkVerify([entry(1, 4, false, true), entry(2, 7, false, true)], {
      signature: 200,
      confirm: false,
    });
    expect(changes.map((c) => [c.ids, c.signature])).toEqual([
      [[1], 99],
      [[2], 200],
    ]);
    expect(planBulkVerify([entry(1, 3, true, false)], { rank: 6, confirm: false })[0]?.rank).toBe(
      4,
    );
  });

  it("confirms the guesses without changing any number", () => {
    const changes = planBulkVerify(entries, { confirm: true });
    expect(changes.every((c) => c.rank === undefined && c.signature === undefined)).toBe(true);
    expect(changes.flatMap((c) => (c.clearRank ? c.ids : []))).toEqual([1, 2]);
    expect(changes.flatMap((c) => (c.clearSignature ? c.ids : []))).toEqual([1, 3]);
  });

  it("does nothing when nothing is asked", () => {
    expect(planBulkVerify(entries, { confirm: false })).toEqual([]);
  });

  it("does nothing for entries that are already verified", () => {
    expect(
      planBulkVerify([entry(1, 7, false, false)], { rank: 5, signature: 100, confirm: true }),
    ).toEqual([]);
  });
});
