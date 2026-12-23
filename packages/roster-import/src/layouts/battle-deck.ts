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

/** Light, neutral-to-cool pixels (silver stars) and gold ones (stars of champions that are not awakened). */
export function isStarPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const silver = min > 115 && max - min < 80 && b >= r - 10;
  const gold = r > 200 && g > 150 && b < 120 && r - b > 100;
  return silver || gold;
}

interface StarRow {
  /** Centre of the first star. */
  x: number;
  y: number;
  stars: number;
  pitch: number;
}

/**
 * Stars of a champion that is already in the battle deck: the whole card is dimmed, so the silver
 * is a darker grey. Used as a second pass, never alone, so it cannot add stray blobs on its own.
 */
export function isDimStarPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return min > 85 && max < 165 && max - min < 50 && b >= r - 10;
}

/** Star rows of the bright cards plus those of the dimmed ones (drafted champions), when the screen has both. */
export function findStarRows(image: RgbaImage): StarRow[] {
  const bright = findStarRowsWith(image, isStarPixel);
  const dim = findStarRowsWith(image, (r, g, b) => isStarPixel(r, g, b) || isDimStarPixel(r, g, b));
  if (dim.length <= bright.length) return bright;
  // The dim pass finds the bright cards too: keep the rows of the first pass and add what only the second found.
  const pitch = bright[0]?.pitch ?? dim[0]?.pitch ?? 25;
  const extra = dim.filter(
    (d) => !bright.some((b) => Math.abs(b.x - d.x) < pitch * 2 && Math.abs(b.y - d.y) < pitch * 2),
  );
  return [...bright, ...extra].sort((a, b) => a.y - b.y || a.x - b.x);
}

function findStarRowsWith(
  image: RgbaImage,
  isStar: (r: number, g: number, b: number) => boolean,
): StarRow[] {
  const { width, height, data } = image;
  const mask = new Uint8Array(width * height);
  for (let p = 0; p < mask.length; p++) {
    const i = p * 4;
    if (isStar(data[i]!, data[i + 1]!, data[i + 2]!)) mask[p] = 1;
  }
  const radius = Math.max(1, Math.round(height * 0.0025));
  const blobs = components(erode(mask, width, height, radius), width, height).filter((c) => {
    const w = c.x1 - c.x0 + 1;
    const h = c.y1 - c.y0 + 1;
    return (
      w >= height * 0.004 &&
      w <= height * 0.035 &&
      h >= height * 0.004 &&
      h <= height * 0.035 &&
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
        rows.push({ x: card[0]!.x, y: card[0]!.y, stars: card.length, pitch });
      }
      card = [];
    };
    for (const c of line) {
      if (card.length > 0 && c.x - card[card.length - 1]!.x > pitch * 1.4) flush();
      card.push(c);
    }
    flush();
  }
  return snapToGrid(keepGridAligned(rows.filter((r) => r.stars >= 2)));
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
  const xs = [...new Set(strong.map((r) => Math.round(r.x)))].sort((a, b) => a - b);
  const xGaps = xs
    .slice(1)
    .map((v, i) => v - xs[i]!)
    .filter((g) => g > 20);
  const ys = [...new Set(strong.map((r) => Math.round(r.y)))].sort((a, b) => a - b);
  const yGaps = ys
    .slice(1)
    .map((v, i) => v - ys[i]!)
    .filter((g) => g > 20);
  const xPitch = xGaps.length > 0 ? Math.min(...xGaps) : 0;
  const yPitch = yGaps.length > 0 ? Math.min(...yGaps) : 0;
  const fitX =
    xPitch > 0 && xs.length >= 3
      ? snap(
          rows.map((r) => r.x),
          xPitch,
        )
      : (v: number) => v;
  const fitY =
    yPitch > 0 && ys.length >= 3
      ? snap(
          rows.map((r) => r.y),
          yPitch,
        )
      : (v: number) => v;
  return rows.map((r) => ({ ...r, x: fitX(r.x), y: fitY(r.y) }));
}

/** True when `value` sits on the grid `origin + n * step`, give or take `tolerance`. */
function onGrid(value: number, origin: number, step: number, tolerance: number): boolean {
  const offset = (((value - origin) % step) + step) % step;
  return Math.min(offset, step - offset) <= tolerance;
}

/**
 * Cards sit on a regular grid. Light blobs elsewhere (a bright eye, a badge) can
 * look like a couple of stars; they do not line up with the grid of the cards
 * that are clearly full rows of stars, so they are dropped.
 */
function keepGridAligned(rows: StarRow[]): StarRow[] {
  const strong = rows.filter((r) => r.stars >= 5);
  if (strong.length < 2) return rows;
  const xs = [...new Set(strong.map((r) => Math.round(r.x)))].sort((a, b) => a - b);
  const xGaps: number[] = [];
  for (let i = 1; i < xs.length; i++) {
    if (xs[i]! - xs[i - 1]! > 20) xGaps.push(xs[i]! - xs[i - 1]!);
  }
  // A short deck has one row of cards: the stars tell how far away another one would be.
  const cardPitch = xGaps.length > 0 ? Math.min(...xGaps) : strong[0]!.pitch * CARD_PITCHES;
  const ys = [...new Set(strong.map((r) => Math.round(r.y)))].sort((a, b) => a - b);
  const yGaps: number[] = [];
  for (let i = 1; i < ys.length; i++) {
    if (ys[i]! - ys[i - 1]! > 20) yGaps.push(ys[i]! - ys[i - 1]!);
  }
  const rowPitch = yGaps.length > 0 ? Math.min(...yGaps) : strong[0]!.pitch * ROW_PITCHES;
  return rows.filter((r) => {
    const xOk = onGrid(r.x, xs[0]!, cardPitch, cardPitch * 0.12);
    const yOk = onGrid(r.y, ys[0]!, rowPitch, rowPitch * 0.08);
    return xOk && yOk;
  });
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

/** The same screen with stars of any size (a tablet, a cropped screenshot): only for when nothing else fits. */
export const battleDeckAnySizeLayout: CardLayout = {
  id: "battle-deck-any-size",
  detect: (image) => findStarRows(image).map((row) => toCard(row, image)),
};
