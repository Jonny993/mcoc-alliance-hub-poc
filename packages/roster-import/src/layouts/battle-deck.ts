import { readLineNumbers } from "../digits";
import { clampRect } from "../image";
import { components, erode, median } from "../shapes";
import type { CardGeometry, CardLayout, Rect, RgbaImage } from "../types";

/**
 * The "Battle Deck" screen: a grid of cards, 8 per row on a phone in landscape.
 * Every card has, top to bottom: the portrait, a row of rarity stars, the
 * "Rank N Sig. NNN" line and a rating row with the class icon and, for
 * ascended champions, a crest with the ascension number.
 *
 * Everything is found from the star rows. Stars are the one thing on the
 * screen that is both bright and neutral (silver) or gold, and the number of
 * stars in a row is the champion's rarity. The size of one star (`s`) gives
 * the scale of the whole card, so the layout also works on other phones.
 */

/** Distance between the centres of two neighbouring stars on the reference screenshots (2556x1179). */
const REFERENCE_PITCH = 25.2;
/** Where the card starts, relative to the centre of its first star, on the reference screenshots. */
const FIRST_STAR_CENTER_X = 10;
const FIRST_STAR_CENTER_Y = 14;
const MAX_STARS = 7;
/** Star pitch divided by the screen height on the reference screenshots, and how far another screen may be from it. */
const REFERENCE_PITCH_RATIO = REFERENCE_PITCH / 1179;
const PITCH_TOLERANCE = 0.12;

/** Distance between two cards of a row, and between two rows of cards, in star pitches. Always the same grid. */
const CARD_PITCHES = 204 / 25;
const ROW_PITCHES = 258 / 25;
/** How far from the grid a card may be found, as a share of the distance between two of them. */
const COLUMN_TOLERANCE = 0.12;
const ROW_TOLERANCE = 0.08;

/** Width divided by height of the reference screenshots. */
const REFERENCE_ASPECT = 2556 / 1179;

/**
 * The height the whole screen had. A picture cut down to a few rows of cards is much wider than a screen,
 * so its own height says nothing about how big a star can be.
 */
const screenHeight = (image: RgbaImage) => Math.max(image.height, image.width / REFERENCE_ASPECT);

/** Light, neutral-to-cool pixels (silver stars) and gold ones (stars of champions that are not awakened). */
export function isStarPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const silver = min > 115 && max - min < 80 && b >= r - 10;
  const gold = r > 200 && g > 150 && b < 120 && r - b > 100;
  return silver || gold;
}

/** A row of stars, with the space between them on the whole screen (`pitch`) and in this very row. */
interface StarRow {
  /** Centre of the first star. */
  x: number;
  y: number;
  stars: number;
  pitch: number;
  /** Null when the row has too few stars, or uneven ones, to measure it. */
  ownPitch: number | null;
}

/** The champions already drafted are listed on the left with smaller stars (0.8 of those of the cards). */
const SMALLER_STARS = 0.9;

/**
 * Stars of a champion that is already in the battle deck: the whole card is dimmed, so the silver
 * is a darker grey. Used as a second pass, never alone, so it cannot add stray blobs on its own.
 */
export function isDimStarPixel(r: number, g: number, b: number, darkest: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min > darkest && max < 165 && max - min < 50 && b >= r - 10;
}

/**
 * How dark a dimmed star may be. No single limit suits every screenshot: with a low one the tips of the stars touch
 * and a row becomes one blob, with a high one a blurred star falls apart.
 */
const DIM_LIMITS = [85, 100, 72] as const;

/** Star rows of the bright cards plus those of the dimmed ones (drafted champions), when the screen has both. */
export function findStarRows(image: RgbaImage): StarRow[] {
  const findDim = (darkest: number) =>
    findStarRowsWith(image, (r, g, b) => isStarPixel(r, g, b) || isDimStarPixel(r, g, b, darkest));
  const brightRows = findStarRowsWith(image, isStarPixel);
  const passes = [findDim(DIM_LIMITS[0])];
  // Most screenshots have no dimmed card: then one look is enough. A dimmed row can also show only some of its stars.
  if (
    passes[0]!.length > brightRows.length ||
    hasSmallerStars(brightRows, passes[0]!) ||
    brightRows.some((r) => r.ownPitch === null)
  ) {
    passes.push(...DIM_LIMITS.slice(1).map(findDim));
  }
  const dim = passes.reduce((a, b) => (countStrong(b) > countStrong(a) ? b : a));
  // When every card is dimmed, the bright rows are only those of the list of drafted champions.
  // With one bright card or none there is no grid to check the bright rows against: the dim pass has it.
  const bright = hasSmallerStars(brightRows, dim)
    ? []
    : keepGridAligned(brightRows, countStrong(brightRows) >= 2 ? brightRows : dim);
  if (dim.length <= bright.length && bright.every((r) => r.ownPitch !== null)) return bright;
  // The dim passes find the bright cards too: keep the rows of the first pass and add what only the others found.
  const pitch = bright[0]?.pitch ?? dim[0]!.pitch;
  const isNear = (a: StarRow, b: StarRow) =>
    Math.abs(a.x - b.x) < pitch * 2 && Math.abs(a.y - b.y) < pitch * 2;
  const firstColumn = Math.min(...dim.filter((r) => r.stars >= 5).map((r) => r.x));
  const rows = [...bright];
  for (const row of [dim, ...passes.filter((pass) => pass !== dim)].flat()) {
    // A star that did not show in one pass may show in another: the fullest row is the right one.
    const known = rows.findIndex((other) => isNear(other, row));
    // A few dim spots are weak evidence: one pass must do, and rows fill up from the left, so none is left of all cards.
    if (
      known < 0 &&
      (row.ownPitch !== null || (passes[0]!.includes(row) && row.x > firstColumn - pitch))
    )
      rows.push(row);
    else if (known < 0) continue;
    else if (row.ownPitch !== null && row.stars > rows[known]!.stars) rows[known] = row;
  }
  return keepGridAligned(rows).sort((a, b) => a.y - b.y || a.x - b.x);
}

/** Whether `rows` are stars of a smaller kind than those of `cards` (all rows of one pass have the same pitch). */
const hasSmallerStars = (rows: StarRow[], cards: StarRow[]) =>
  (rows[0]?.pitch ?? 0) < (cards[0]?.pitch ?? 0) * SMALLER_STARS;

const countStrong = (rows: StarRow[]) => rows.filter((r) => r.stars >= 5).length;

/** Space between the stars of one row, when there are enough of them and they are evenly spaced. */
function measurePitch(stars: readonly { x: number }[]): number | null {
  if (stars.length < 5) return null;
  const pitch = (stars[stars.length - 1]!.x - stars[0]!.x) / (stars.length - 1);
  const even = stars.every((s, i) => Math.abs(s.x - stars[0]!.x - i * pitch) <= pitch * 0.15);
  return even ? pitch : null;
}

/**
 * Leaves out the list of drafted champions. It has rows of stars like the cards, but smaller and on another
 * grid: with them the cards, which are the ones to read, would not line up and be dropped.
 */
function dropDraftedList(rows: StarRow[]): StarRow[] {
  const biggest = Math.max(0, ...rows.map((r) => r.ownPitch ?? 0));
  const isSmaller = (r: StarRow) => r.ownPitch !== null && r.ownPitch < biggest * SMALLER_STARS;
  if (!rows.some(isSmaller)) return rows;
  const cards = rows.filter((r) => !isSmaller(r));
  // The space measured on the whole screen mixed the two sizes.
  const pitches = cards.flatMap((r) => (r.ownPitch === null ? [] : [r.ownPitch]));
  const pitch = pitches.reduce((a, b) => a + b, 0) / pitches.length;
  return cards.map((r) => ({ ...r, pitch }));
}

function findStarRowsWith(
  image: RgbaImage,
  isStar: (r: number, g: number, b: number) => boolean,
): StarRow[] {
  const { width, height, data } = image;
  const screen = screenHeight(image);
  const mask = new Uint8Array(width * height);
  for (let p = 0; p < mask.length; p++) {
    const i = p * 4;
    if (isStar(data[i]!, data[i + 1]!, data[i + 2]!)) mask[p] = 1;
  }
  const radius = Math.max(1, Math.round(screen * 0.0025));
  const blobs = components(erode(mask, width, height, radius), width, height).filter((c) => {
    const w = c.x1 - c.x0 + 1;
    const h = c.y1 - c.y0 + 1;
    return (
      w >= screen * 0.004 &&
      w <= screen * 0.035 &&
      h >= screen * 0.004 &&
      h <= screen * 0.035 &&
      Math.abs(w - h) <= 6
    );
  });
  if (blobs.length === 0) return [];

  // Stars of one row share a vertical centre.
  const size = median(blobs.map((c) => c.x1 - c.x0 + 1));
  const centres = blobs
    .map((c) => ({ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }))
    .sort((a, b) => a.y - b.y);
  const lines: { x: number; y: number }[][] = [];
  for (const c of centres) {
    const line = lines.find((l) => Math.abs(l[0]!.y - c.y) <= size * 0.4);
    if (line) line.push(c);
    else lines.push([c]);
  }

  // Distance between neighbouring stars of one card: the common small gap.
  const gaps: number[] = [];
  for (const line of lines) {
    line.sort((a, b) => a.x - b.x);
    for (let i = 1; i < line.length; i++) gaps.push(line[i]!.x - line[i - 1]!.x);
  }
  gaps.sort((a, b) => a - b);
  const smallest = gaps[Math.floor(gaps.length * 0.1)] ?? size;
  // The average of all of them: on a small screenshot half a pixel per star moves the ascension digit out of its box.
  const starGaps = gaps.filter((g) => g <= smallest * 1.3 && g >= smallest * 0.7);
  const middle = median(starGaps);
  const close = starGaps.filter((g) => Math.abs(g - middle) <= Math.max(1.5, middle * 0.08));
  const pitch = close.reduce((a, b) => a + b, 0) / close.length;

  const rows: StarRow[] = [];
  for (const line of lines) {
    let card: { x: number; y: number }[] = [];
    const flush = () => {
      // A row needs at least two stars to be told apart from a stray blob, except
      // on cards with a single star, where the blob must sit alone with room around it.
      if (card.length >= 1 && card.length <= MAX_STARS) {
        rows.push({
          x: card[0]!.x,
          y: card[0]!.y,
          stars: card.length,
          pitch,
          ownPitch: measurePitch(card),
        });
      }
      card = [];
    };
    for (const c of line) {
      if (card.length > 0 && c.x - card[card.length - 1]!.x > pitch * 1.4) flush();
      card.push(c);
    }
    flush();
  }
  return dropDoubles(
    snapToGrid(keepGridAligned(dropDraftedList(rows.filter((r) => r.stars >= 2)))),
  ).map((row) => countHiddenStars(image, row));
}

/** How alike two places must look for the second one to hold a star too: stars are all drawn the same. */
const SAME_STAR = 0.85;

/**
 * The last star of a full row can touch the light frame of the card and be lost with it. Where the next
 * star would be, look for the same picture as the last one that was found.
 */
function countHiddenStars(image: RgbaImage, row: StarRow): StarRow {
  if (row.stars < 5) return row;
  const radius = Math.round(row.pitch * 0.4);
  const patch = (cx: number, cy: number) => {
    const values: number[] = [];
    for (let y = Math.round(cy) - radius; y <= Math.round(cy) + radius; y++) {
      for (let x = Math.round(cx) - radius; x <= Math.round(cx) + radius; x++) {
        const p = (y * image.width + x) * 4;
        const inside = x >= 0 && y >= 0 && x < image.width && y < image.height;
        values.push(inside ? Math.min(image.data[p]!, image.data[p + 1]!, image.data[p + 2]!) : 0);
      }
    }
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const centred = values.map((v) => v - mean);
    const norm = Math.hypot(...centred) || 1;
    return centred.map((v) => v / norm);
  };
  let { stars } = row;
  while (stars < MAX_STARS) {
    const last = patch(row.x + (stars - 1) * row.pitch, row.y);
    let best = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const next = patch(row.x + stars * row.pitch + dx, row.y + dy);
        best = Math.max(
          best,
          next.reduce((sum, v, i) => sum + v * last[i]!, 0),
        );
      }
    }
    if (best < SAME_STAR) break;
    stars++;
  }
  return stars === row.stars ? row : { ...row, stars };
}

/** The stars of one card can end up on two lines: after snapping, both sit on the same spot. */
function dropDoubles(rows: StarRow[]): StarRow[] {
  return rows.filter(
    (row, i) =>
      !rows.some(
        (other, j) =>
          j !== i &&
          Math.abs(other.x - row.x) < row.pitch * 2 &&
          Math.abs(other.y - row.y) < row.pitch * 2 &&
          (other.stars > row.stars || (other.stars === row.stars && j < i)),
      ),
  );
}

/**
 * Star centres wobble by a few pixels (a dim star shifts the blob), but the cards
 * themselves sit on an exact grid. Fit the columns and rows with a straight line and
 * move every card onto it, so the small boxes (the ascension digit!) land right.
 */
function snapToGrid(rows: StarRow[]): StarRow[] {
  if (rows.length < 4) return rows;
  const snap = (values: number[], pitch: number): ((v: number) => number) => {
    const origin = Math.min(...values);
    const index = (v: number) => Math.round((v - origin) / pitch);
    const points = values.map((v) => [index(v), v] as const);
    // Theil-Sen: median of pairwise slopes, then median intercept. Robust to a few bad blobs.
    const slopes: number[] = [];
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        if (points[j]![0] !== points[i]![0]) {
          slopes.push((points[j]![1] - points[i]![1]) / (points[j]![0] - points[i]![0]));
        }
      }
    }
    const slope = slopes.length > 0 ? median(slopes) : pitch;
    const intercept = median(points.map(([c, v]) => v - slope * c));
    return (v) => intercept + slope * index(v);
  };
  const strong = rows.filter((r) => r.stars >= 5);
  if (strong.length === 0) return rows;
  const { pitch } = strong[0]!;
  const fit = (axis: "x" | "y", expected: number, tolerance: number) => {
    const positions = strong.map((r) => r[axis]);
    // With fewer than three columns (or rows) there is nothing to average out.
    if (new Set(positions.map(Math.round)).size < 3) return (v: number) => v;
    const { step } = findGrid(positions, expected, tolerance);
    return snap(
      rows.map((r) => r[axis]),
      step,
    );
  };
  const fitX = fit("x", pitch * CARD_PITCHES, COLUMN_TOLERANCE);
  const fitY = fit("y", pitch * ROW_PITCHES, ROW_TOLERANCE);
  return rows.map((r) => ({ ...r, x: fitX(r.x), y: fitY(r.y) }));
}

/** True when `value` sits on the grid `origin + n * step`, give or take `tolerance`. */
function onGrid(value: number, origin: number, step: number, tolerance: number): boolean {
  const offset = (((value - origin) % step) + step) % step;
  return Math.min(offset, step - offset) <= tolerance;
}

/**
 * Where the grid starts and how far apart its lines are, along one side: of the likely distances, the one that most of
 * the cards agree on. One card found a star too late must not decide for all the others.
 */
function findGrid(positions: number[], expected: number, tolerance: number) {
  const values = [...new Set(positions.map(Math.round))].sort((a, b) => a - b);
  const gaps = values
    .slice(1)
    .map((v, i) => v - values[i]!)
    // Two cards are never much closer than that: one of them would be a false one.
    .filter((g) => g > expected * 0.7);
  const close = gaps.filter((g) => Math.abs(g / expected - 1) < 0.04);
  // A short deck has one row of cards: the stars tell how far away another one would be.
  const steps = [
    ...(gaps.length > 0 ? [Math.min(...gaps)] : []),
    ...(close.length > 0 ? [median(close)] : []),
    expected,
  ];
  let best = { origin: values[0]!, step: steps[0]!, cards: 0 };
  for (const step of steps) {
    for (const origin of values) {
      const cards = positions.filter((v) => onGrid(v, origin, step, step * tolerance)).length;
      if (cards > best.cards) best = { origin, step, cards };
    }
  }
  return {
    step: best.step,
    includes: (v: number) => onGrid(v, best.origin, best.step, best.step * tolerance),
  };
}

/**
 * Cards sit on a regular grid. Light blobs elsewhere (a bright eye, a badge) can
 * look like a couple of stars; they do not line up with the grid of the cards
 * that are clearly full rows of stars, so they are dropped. `reference` holds those cards.
 */
function keepGridAligned(rows: StarRow[], reference: StarRow[] = rows): StarRow[] {
  const strong = reference.filter((r) => r.stars >= 5);
  if (strong.length < 2) return rows;
  const { pitch } = strong[0]!;
  const columns = findGrid(
    strong.map((r) => r.x),
    pitch * CARD_PITCHES,
    COLUMN_TOLERANCE,
  );
  const lines = findGrid(
    strong.map((r) => r.y),
    pitch * ROW_PITCHES,
    ROW_TOLERANCE,
  );
  return rows.filter((r) => columns.includes(r.x) && lines.includes(r.y));
}

function rect(row: StarRow, k: number, dx: number, dy: number, w: number, h: number): Rect {
  return {
    x: row.x + (dx - FIRST_STAR_CENTER_X) * k,
    y: row.y + (dy - FIRST_STAR_CENTER_Y) * k,
    width: w * k,
    height: h * k,
  };
}

/** Offsets below are in reference-screenshot pixels, measured from the top-left corner of the star row. */
function toCard(row: StarRow, image: RgbaImage): CardGeometry {
  const k = row.pitch / REFERENCE_PITCH;
  const portrait = rect(row, k, 2, -95, 168, 90);
  const top = row.y - FIRST_STAR_CENTER_Y * k;
  return {
    layout: "battle-deck",
    stars: row.stars,
    portrait: clampRect(portrait, image),
    rankLine: clampRect(rect(row, k, -2, 29, 180, 25), image),
    classIcon: rect(row, k, 2, 55, 28, 28),
    ascensionCrest: rect(row, k, 136, 52, 36, 32),
    ascensionDigit: rect(row, k, 147, 59, 14, 17),
    // Portrait or rating row falls off the screen.
    clipped: portrait.y < 0 || top + 84 * k > image.height,
  };
}

/**
 * The Battle Deck at its usual proportions. The size of its stars tells it apart from the My Champions
 * screen, whose stars are 1.5 times bigger, so it is safe to try first.
 */
export const battleDeckLayout: CardLayout = {
  id: "battle-deck",
  detect(image) {
    const rows = findStarRows(image);
    const ratio = (rows[0]?.pitch ?? 0) / image.height;
    if (Math.abs(ratio / REFERENCE_PITCH_RATIO - 1) > PITCH_TOLERANCE) return [];
    return rows.map((row) => toCard(row, image));
  },
};

/**
 * A picture cut down to some rows of cards: the stars are too big for its height, about as big as those of
 * the My Champions screen. What tells the two apart is the "Rank N Sig. NNN" line under the stars.
 */
export const battleDeckCroppedLayout: CardLayout = {
  id: "battle-deck-cropped",
  detect(image) {
    const cards = battleDeckAnySizeLayout.detect(image);
    const readable = cards.filter((card) => readLineNumbers(image, card.rankLine)).length;
    return readable * 2 >= cards.length ? cards.map((card) => ({ ...card, cropped: true })) : [];
  },
};

/** The same screen with stars of any size (a tablet, a cropped screenshot): only for when nothing else fits. */
export const battleDeckAnySizeLayout: CardLayout = {
  id: "battle-deck-any-size",
  detect: (image) => findStarRows(image).map((row) => toCard(row, image)),
};
