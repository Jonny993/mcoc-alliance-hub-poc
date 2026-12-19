/**
 * The classic Alliance War map, laid out as in the reference app: boss on top, then diamonds,
 * islands, step 2 and step 1. Step rows have nine columns, one per path, grouped by three.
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

/** Position and size of everything on the exported image, in pixels. */
export interface ExportLayout {
  width: number;
  height: number;
  radius: number;
  nodes: { node: number; x: number; y: number }[];
  sections: { section: MapSection; x: number; y: number; width: number; height: number }[];
}

const CELL_W = 96;
const ROW_H = 104;
const PAD = 16;
const TITLE_H = 24;
const GAP = 12;
const MAP_W = 9 * CELL_W;

/** Centres of the nodes of the exported map: same arrangement as the screen. */
export function exportLayout(): ExportLayout {
  const nodes: ExportLayout["nodes"] = [];
  const sections: ExportLayout["sections"] = [];
  let y = 0;

  const section = (key: MapSection, rows: number) => {
    const height = TITLE_H + rows * ROW_H + PAD;
    sections.push({ section: key, x: 0, y, width: MAP_W, height });
    const top = y + TITLE_H;
    y += height + GAP;
    return top;
  };
  const place = (node: number, centerX: number, row: number, top: number) =>
    nodes.push({ node, x: centerX, y: top + row * ROW_H + ROW_H / 2 - 8 });
  const group = (list: readonly number[], centerX: number, row: number, top: number) => {
    const start = centerX - ((list.length - 1) * CELL_W) / 2;
    list.forEach((node, i) => place(node, start + i * CELL_W, row, top));
  };

  let top = section("boss", 1);
  group(classicMap.boss, MAP_W / 2, 0, top);

  top = section("diamonds", 2);
  classicMap.diamonds.forEach((row, r) => group(row, MAP_W / 2, r, top));

  top = section("islands", 2);
  group(classicMap.islands.centre, MAP_W / 2, 0, top);
  group(classicMap.islands.left, PAD + CELL_W * 1.5, 1, top);
  group(classicMap.islands.right, MAP_W - PAD - CELL_W * 1.5, 1, top);

  for (const [key, map] of [
    ["step2", classicMap.step2],
    ["step1", classicMap.step1],
  ] as const) {
    top = section(key, 2);
    map.top.forEach((node, i) => place(node, CELL_W * (i + 0.5), 0, top));
    map.bottom.forEach((node, i) => place(node, CELL_W * (i + 0.5), 1, top));
  }

  return { width: MAP_W, height: y - GAP, radius: 30, nodes, sections };
}
