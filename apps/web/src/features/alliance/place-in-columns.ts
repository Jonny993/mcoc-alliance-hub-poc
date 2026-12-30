/**
 * Where a grid of two columns puts rows that take one or more rows each, in order, the way the
 * browser does: each at the first free place after the one before. Used to draw the dividers.
 */
export function placeInColumns(
  spans: readonly number[],
  columns = 2,
): { row: number; column: number }[] {
  const taken = new Set<string>();
  const free = (row: number, column: number, span: number) => {
    for (let i = 0; i < span; i++) if (taken.has(`${row + i},${column}`)) return false;
    return true;
  };
  let row = 0;
  let column = 0;
  return spans.map((span) => {
    while (!free(row, column, span)) {
      column += 1;
      if (column === columns) {
        column = 0;
        row += 1;
      }
    }
    const placed = { row, column };
    for (let i = 0; i < span; i++) taken.add(`${row + i},${column}`);
    column += 1;
    if (column === columns) {
      column = 0;
      row += 1;
    }
    return placed;
  });
}
