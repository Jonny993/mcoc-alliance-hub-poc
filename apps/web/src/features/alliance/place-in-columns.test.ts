import { describe, expect, it } from "vitest";

import { placeInColumns } from "./place-in-columns";

describe("placeInColumns", () => {
  it("fills two columns row by row", () => {
    expect(placeInColumns([1, 1, 1])).toEqual([
      { row: 0, column: 0 },
      { row: 0, column: 1 },
      { row: 1, column: 0 },
    ]);
  });

  it("puts what follows a tall block beside it, then continues under it", () => {
    const cells = placeInColumns([3, 1, 1, 1, 1, 1]);
    expect(cells[0]).toEqual({ row: 0, column: 0 });
    expect(cells.slice(1, 4)).toEqual([
      { row: 0, column: 1 },
      { row: 1, column: 1 },
      { row: 2, column: 1 },
    ]);
    expect(cells.slice(4)).toEqual([
      { row: 3, column: 0 },
      { row: 3, column: 1 },
    ]);
  });
});
