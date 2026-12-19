import { clampRect } from "../image";
import { components, erode, median } from "../shapes";
import type { CardGeometry, CardLayout, Rect, RgbaImage } from "../types";
import { isStarPixel } from "./battle-deck";

/**
 * The "My Champions" screen: a grid of 6 cards per row on a phone in landscape.
 * Every card has, top to bottom: the portrait, a row of rarity stars, the champion's
 * name, and a rating row with the class icon and (for ascendable champions) a winged
 * badge holding the ascension level. Rank and signature are NOT shown.
 *
 * Stars are found like on the Battle Deck, but the cards need more care: the
 * stars touch the portrait, so some of them merge with bright parts of the art
 * and get lost. A card is therefore measured by the leftmost and rightmost star
 * found in its grid column, not by counting blobs.
 *
 * Offsets are in pixels of the reference screenshot (2556x1179), relative to the
 * centre of the star row, and scale with the distance between two stars.
 */

/** Distance between the centres of two neighbouring stars on the reference screenshot. */
const REFERENCE_PITCH = 37.2;
/** Distance between the centres of two neighbouring cards on the reference screenshot. */
const REFERENCE_CARD_PITCH = 343.8;
/** Star pitch divided by the screen height on the reference screenshot. */
const REFERENCE_PITCH_RATIO = REFERENCE_PITCH / 1179;
const MAX_STARS = 7;
/** Width of one star blob after erosion, in reference pixels. */
const REFERENCE_STAR_WIDTH = 20;

interface Blob {
  x0: number;
  x1: number;
  cy: number;
  /** True for a single, clean star (not merged with anything). */
  clean: boolean;
}

interface StarRow {
  /** Horizontal centre of the card. */
  cx: number;
  /** Vertical centre of the stars. */
  cy: number;
  stars: number;
  /** Left and right edge of the stars. */
  left: number;
  right: number;
  pitch: number;
}

function findBlobs(image: RgbaImage): Blob[] {
  const { width, height, data } = image;
  const mask = new Uint8Array(width * height);
  for (let p = 0; p < mask.length; p++) {
    const i = p * 4;
    if (isStarPixel(data[i]!, data[i + 1]!, data[i + 2]!)) mask[p] = 1;
  }
  const radius = Math.max(1, Math.round(height * 0.0025));
  const blobs: Blob[] = [];
  for (const c of components(erode(mask, width, height, radius), width, height)) {
    const w = c.x1 - c.x0 + 1;
    const h = c.y1 - c.y0 + 1;
    if (w < height * 0.008 || h < height * 0.01 || h > height * 0.05) continue;
    const clean = w <= height * 0.03 && h <= height * 0.03 && Math.abs(w - h) <= 6;
    blobs.push({ x0: c.x0, x1: c.x1, cy: (c.y0 + c.y1) / 2, clean });
  }
  return blobs;
}

/** The usual distance between neighbouring stars: the common small gap along each row. */
function starPitch(clean: Blob[], tolerance: number): number {
  const gaps: number[] = [];
  const byRow: Blob[][] = [];
  for (const b of [...clean].sort((p, q) => p.cy - q.cy)) {
    const row = byRow.find((r) => Math.abs(r[0]!.cy - b.cy) <= tolerance);
    if (row) row.push(b);
    else byRow.push([b]);
  }
  for (const row of byRow) {
    row.sort((p, q) => p.x0 - q.x0);
    for (let i = 1; i < row.length; i++) gaps.push(row[i]!.x0 - row[i - 1]!.x0);
  }
  gaps.sort((p, q) => p - q);
  const smallest = gaps[Math.floor(gaps.length * 0.1)] ?? 0;
  const rough = median(gaps.filter((g) => g <= smallest * 1.3));
  if (rough === 0) return 0;

  // The cards are a few hundred pixels apart, so a pitch that is off by a
  // fraction of a pixel moves the last column by several. Measure it over every
  // pair of neighbouring stars instead (a lost star leaves a gap of two or three
  // pitches, which rounds to the right number of intervals).
  let distance = 0;
  let intervals = 0;
  for (const row of byRow) {
    for (let i = 1; i < row.length; i++) {
      const dx = row[i]!.x0 - row[i - 1]!.x0;
      if (dx > rough * 2.6) continue;
      distance += dx;
      intervals += Math.max(1, Math.round(dx / rough));
    }
  }
  return intervals > 0 ? distance / intervals : rough;
}

/**
 * Where the cards' centres sit, modulo the card pitch. A cluster of stars could
 * belong to a card of 1 to 7 stars, and the star at either end is reliable, so
 * every cluster votes for the centres it would have under each reading; the
 * centre that most clusters agree on is the grid.
 */
function gridOrigin(
  clusters: { left: number; right: number }[],
  cardPitch: number,
  pitch: number,
  starWidth: number,
): number {
  const size = Math.ceil(cardPitch);
  const votes = new Float64Array(size);
  const spread = Math.max(2, Math.round(pitch * 0.2));
  const vote = (centre: number) => {
    const at = Math.round(((centre % cardPitch) + cardPitch) % cardPitch);
    for (let d = -spread; d <= spread; d++) votes[(at + d + size) % size]! += 1;
  };
  for (const c of clusters) {
    for (let n = 1; n <= MAX_STARS; n++) {
      const half = ((n - 1) * pitch + starWidth) / 2;
      vote(c.left + half);
      vote(c.right - half);
    }
  }
  let best = 0;
  for (let i = 1; i < size; i++) if (votes[i]! > votes[best]!) best = i;
  return best;
}

export function findCardRows(image: RgbaImage): StarRow[] {
  const height = image.height;
  const blobs = findBlobs(image);
  const clean = blobs.filter((b) => b.clean);
  if (clean.length < 3) return [];

  const starWidth = median(clean.map((b) => b.x1 - b.x0 + 1));
  const rowTolerance = starWidth * 0.4;
  const pitch = starPitch(clean, rowTolerance);
  // The star pitch is a fixed fraction of the screen height on this screen. Another screen (the
  // Battle Deck has smaller stars) must not be mistaken for it.
  const pitchRatio = pitch / height;
  if (pitchRatio < REFERENCE_PITCH_RATIO * 0.88 || pitchRatio > REFERENCE_PITCH_RATIO * 1.12) {
    return [];
  }

  // Rows of cards: stars of one row share a vertical centre.
  const bands: { cy: number; count: number }[] = [];
  for (const b of [...clean].sort((a, c) => a.cy - c.cy)) {
    const band = bands.find((r) => Math.abs(r.cy - b.cy) <= rowTolerance);
    if (band) {
      band.cy = (band.cy * band.count + b.cy) / (band.count + 1);
      band.count++;
    } else bands.push({ cy: b.cy, count: 1 });
  }
  // A band of a few stray blobs (a bright eye, a badge) is not a row of cards.
  const strongest = Math.max(...bands.map((r) => r.count));
  const rows = bands.filter((r) => r.count >= Math.max(3, strongest * 0.3));

  // Cards sit a fixed number of star pitches apart, so the card pitch follows
  // from the star pitch. Which column the grid starts at is found from the
  // clusters of stars (see `gridOrigin`).
  const clusters: { left: number; right: number }[] = [];
  for (const row of rows) {
    const inRow = clean
      .filter((b) => Math.abs(b.cy - row.cy) <= rowTolerance)
      .sort((a, b) => a.x0 - b.x0);
    let first = inRow[0];
    let last = inRow[0];
    const flush = () => {
      if (first && last) {
        clusters.push({ left: first.x0, right: last.x1 });
      }
    };
    for (const b of inRow) {
      if (last && b.x0 - last.x1 > pitch * 1.4) {
        flush();
        first = b;
      }
      last = b;
    }
    flush();
  }
  const cardPitch = pitch * (REFERENCE_CARD_PITCH / REFERENCE_PITCH);
  const origin = gridOrigin(clusters, cardPitch, pitch, starWidth);

  const result: StarRow[] = [];
  for (const row of rows) {
    const columns = new Map<number, Blob[]>();
    for (const b of blobs) {
      if (Math.abs(b.cy - row.cy) > height * 0.012) continue;
      const column = Math.round(((b.x0 + b.x1) / 2 - origin) / cardPitch);
      const list = columns.get(column) ?? [];
      list.push(b);
      columns.set(column, list);
    }
    for (const [column, list] of columns) {
      if (list.filter((b) => b.clean).length === 0) continue;
      const left = Math.min(...list.map((b) => b.x0));
      const right = Math.max(...list.map((b) => b.x1));
      // Stars are centred on the card, so the star farthest from the centre gives
      // the width of the whole row even when the other end was lost.
      const centre = origin + column * cardPitch;
      const half = Math.max(centre - left, right - centre);
      const stars = Math.round((2 * half - starWidth) / pitch) + 1;
      if (stars < 1 || stars > MAX_STARS) continue;
      result.push({
        cx: centre,
        cy: row.cy,
        stars,
        left: centre - half,
        right: centre + half,
        pitch,
      });
    }
  }
  return result.sort((a, b) => a.cy - b.cy || a.cx - b.cx);
}

function rect(row: StarRow, k: number, dx: number, dy: number, w: number, h: number): Rect {
  return { x: row.cx + dx * k, y: row.cy + dy * k, width: w * k, height: h * k };
}

/**
 * The last row of the grid is often cut by the bottom of the screen: the portraits are there but the
 * stars, name and badges are not. Such a row is placed from the distance between the rows above it, and
 * only has its portrait to go by. Its rarity is a guess (the most common one on the screen).
 */
function cutOffRow(rows: readonly StarRow[], image: RgbaImage): StarRow[] {
  const lines = [...new Set(rows.map((r) => Math.round(r.cy)))].sort((a, b) => a - b);
  if (lines.length < 2) return [];
  const gaps = lines.slice(1).map((y, i) => y - lines[i]!);
  const rowGap = median(gaps);
  const last = lines[lines.length - 1]!;
  const above = rows.filter((r) => Math.abs(r.cy - last) <= 2);
  const reference = above[0];
  if (!reference) return [];
  const cy = last + rowGap;
  const k = reference.pitch / REFERENCE_PITCH;
  // Most of the portrait must be on screen, and this row must not be off it entirely.
  if (cy - 130 * k + 0.85 * 118 * k > image.height) return [];
  const counts = new Map<number, number>();
  for (const r of rows) counts.set(r.stars, (counts.get(r.stars) ?? 0) + 1);
  const stars = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]![0];
  return above.map((r) => ({ ...r, cy, stars, left: r.cx, right: r.cx }));
}

export const myChampionsLayout: CardLayout = {
  id: "my-champions",
  detect(image) {
    const found = findCardRows(image);
    const hidden = new Set(cutOffRow(found, image));
    return [...found, ...hidden].map((row): CardGeometry => {
      const k = row.pitch / REFERENCE_PITCH;
      const starWidth = REFERENCE_STAR_WIDTH * k;
      const portrait = clampRect(rect(row, k, -90, -130, 180, 118), image);
      // This screen has no "Rank N Sig. NNN" line.
      const rankLine = { x: 0, y: 0, width: 0, height: 0 };
      if (hidden.has(row)) {
        return {
          layout: "my-champions",
          stars: row.stars,
          portrait,
          rankLine,
          classIcon: null,
          ascensionCrest: null,
          ascensionDigit: null,
          clipped: true,
        };
      }
      return {
        layout: "my-champions",
        stars: row.stars,
        portrait,
        rankLine,
        classIcon: rect(row, k, 30, 64, 64, 40),
        ascensionCrest: rect(row, k, 96, 58, 56, 50),
        ascensionDigit: rect(row, k, 114, 70, 18, 22),
        starRow: {
          x: row.left,
          y: row.cy - starWidth / 2,
          width: row.right - row.left,
          height: starWidth,
        },
        nameLine: clampRect(rect(row, k, -124, 31, 252, 26), image),
        // The rating row falls off the screen.
        clipped: row.cy + 112 * k > image.height,
      };
    });
  },
};
