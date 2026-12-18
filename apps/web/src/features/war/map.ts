/**
 * The classic Alliance War map, laid out as in the reference app: boss on top, then diamonds,
 * islands, step 2 and step 1. Step rows have nine columns, one per path.
 */
export type MapSection = "boss" | "diamonds" | "islands" | "step2" | "step1";

export const sectionLabels: Record<MapSection, string> = {
  boss: "Boss",
  diamonds: "Diamonds",
  islands: "Islands",
  step2: "Step 2",
  step1: "Step 1",
};

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const classicMap = {
  boss: [50],
  /** Two rows of two. */
  diamonds: [
    [48, 49],
    [46, 47],
  ],
  /** Centre group above, left and right groups below. */
  islands: { centre: [43, 44, 45], left: [40, 41, 42], right: [37, 38, 39] },
  /** Nine paths: top row and bottom row. */
  step2: { top: range(28, 36), bottom: range(19, 27) },
  step1: { top: range(10, 18), bottom: range(1, 9) },
} as const;

export const NODE_COUNT = 50;
export const allNodes = range(1, NODE_COUNT);

export function isNode(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= NODE_COUNT;
}

export function sectionOf(node: number): MapSection {
  if (node === 50) return "boss";
  if (node >= 46) return "diamonds";
  if (node >= 37) return "islands";
  if (node >= 19) return "step2";
  return "step1";
}

/** Path (column 1–9) of a step node; undefined for islands, diamonds and boss. */
export function pathOf(node: number): number | undefined {
  if (node >= 1 && node <= 18) return ((node - 1) % 9) + 1;
  if (node >= 19 && node <= 36) return ((node - 19) % 9) + 1;
  return undefined;
}

/**
 * The "Path a/b" label of a player: their step 1 path, then their step 2 path ("–" when missing).
 */
export function pathLabel(nodes: number[]): string | undefined {
  const step1 = nodes.filter((node) => node <= 18).map(pathOf);
  const step2 = nodes.filter((node) => node >= 19 && node <= 36).map(pathOf);
  if (step1.length === 0 && step2.length === 0) return undefined;
  const first = (values: (number | undefined)[]) =>
    values[0] !== undefined ? String(values[0]) : "–";
  return `Path ${first(step1)}/${first(step2)}`;
}
