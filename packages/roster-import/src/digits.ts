import { resample } from "./image";
import type { Rect, RgbaImage } from "./types";

/**
 * Reads the two numbers of a card's "Rank 5 Sig. 200" line by the shape of the digits. The words around them change
 * with the language of the game ("Rango 4 Chiave 200") and the text reader mistakes the slashed zero for other digits,
 * above all on a small screenshot. The digits are always the same and brighter than the words.
 */

/** The line is looked at in the size it has on the reference screenshots (2556x1179). */
const LINE_WIDTH = 180;
const LINE_HEIGHT = 25;
/** A little more around it: a long line ends right at the edge of the card. */
const COLUMNS = LINE_WIDTH + 6;
const ROWS = LINE_HEIGHT + 1;
/** The signature is in the right half, up to the border of the card. The rank is to the left of it. */
const SIGNATURE_START = 95;
const RANK_START = 30;
const BORDER = 174;

/** Room a digit takes, the thickness of the pen and the empty room above and below, all in digit heights. */
const ADVANCE = 0.9;
const PEN = 0.13;
const CLEAR = 0.1;
const DEFAULT_TOP = 3.5;
const DEFAULT_HEIGHT = 15;

/** Background and digits are this close only on a dimmed card (a champion already drafted). */
const DIMMED_CONTRAST = 0.25;

/** Below this a shape is no digit at all. */
const MIN_FIT = 0.55;
/** In front of a number, already this much makes a digit that was missed. */
const MISSED_FIT = 0.45;
/** From here on a number can be trusted. */
const SURE_FIT = 0.6;
const SURE_MARGIN = 0.01;

/**
 * Each digit as pen strokes ("x,y x,y ..." in percent of its box) and the width of the box in digit heights. Drawn by
 * hand after the look of the game's font: squarish with round corners, and a slash through the zero.
 */
const DIGITS: Record<string, { width: number; strokes: string[] }> = {
  "0": {
    width: 0.82,
    strokes: [
      "0,20 7,6 24,0 76,0 93,6 100,20 100,80 93,94 76,100 24,100 7,94 0,80 0,20",
      "7,91 93,9",
    ],
  },
  "1": { width: 0.75, strokes: ["12,24 50,0 50,100"] },
  "2": {
    width: 0.75,
    strokes: [
      "0,25 0,20 7,6 24,0 76,0 93,6 100,20 100,34 93,45 76,50 24,58 7,64 0,76 0,100 100,100",
    ],
  },
  "3": {
    width: 0.75,
    strokes: [
      "0,24 0,16 7,5 24,0 73,0 90,5 97,16 97,32 90,43 73,48 40,48",
      "73,48 93,53 100,66 100,82 93,95 76,100 24,100 7,95 0,82 0,76",
    ],
  },
  "4": { width: 0.8, strokes: ["75,100 75,0 0,73 100,73"] },
  "5": {
    width: 0.75,
    strokes: ["95,0 8,0 4,46 24,42 76,42 93,47 100,60 100,82 93,95 76,100 24,100 7,95 0,82 0,76"],
  },
  "6": {
    width: 0.75,
    strokes: [
      "96,24 90,7 74,0 24,0 7,6 0,20 0,80 7,94 24,100 76,100 93,95 100,82 100,60 93,47 76,42 20,42 2,50",
    ],
  },
  "7": { width: 0.75, strokes: ["0,0 100,0 100,12 40,100"] },
  "8": {
    width: 0.75,
    strokes: [
      "3,15 10,4 27,0 73,0 90,4 97,15 97,33 90,43 73,48 27,48 10,43 3,33 3,15",
      "0,66 7,53 24,48 76,48 93,53 100,66 100,82 93,95 76,100 24,100 7,95 0,82 0,66",
    ],
  },
  "9": {
    width: 0.75,
    strokes: [
      "4,76 10,93 26,100 76,100 93,94 100,80 100,20 93,6 76,0 24,0 7,5 0,18 0,40 7,53 24,58 80,58 98,50",
    ],
  },
};

interface Template {
  digit: string;
  width: number;
  height: number;
  values: Float32Array;
}

type Point = readonly [number, number];

function distance(x: number, y: number, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}

interface Look {
  /** Thickness of the pen, in digit heights. */
  pen: number;
  /** How much wider than in the line of numbers. */
  stretch: number;
}
const LINE_LOOK: Look = { pen: PEN, stretch: 1 };

/** Draws a digit, `soft` pixels blurred, ready to be compared: mean 0 and length 1. */
function draw(digit: string, height: number, soft: number, look = LINE_LOOK): Template {
  const shape = DIGITS[digit]!;
  const width = Math.round(ADVANCE * look.stretch * height);
  const rows = Math.round((1 + 2 * CLEAR) * height);
  const pen = look.pen * height;
  const boxWidth = shape.width * look.stretch * height - pen;
  const boxHeight = height - pen;
  const strokes = shape.strokes.map((stroke) =>
    stroke.split(" ").map((point): Point => {
      const [x, y] = point.split(",").map(Number) as [number, number];
      return [
        (width - boxWidth) / 2 + (x / 100) * boxWidth,
        (rows - boxHeight) / 2 + (y / 100) * boxHeight,
      ];
    }),
  );
  const values = new Float32Array(width * rows);
  for (let i = 0; i < values.length; i++) {
    const x = (i % width) + 0.5;
    const y = Math.floor(i / width) + 0.5;
    let nearest = Infinity;
    for (const stroke of strokes) {
      for (let p = 1; p < stroke.length; p++) {
        nearest = Math.min(nearest, distance(x, y, stroke[p - 1]!, stroke[p]!));
      }
    }
    values[i] = 1 / (1 + Math.exp((nearest - pen / 2) / soft));
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const length = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0));
  return { digit, width, height: rows, values: values.map((v) => (v - mean) / length) };
}

const drawn = new Map<string, Template[]>();

function templatesFor(height: number, soft: number): Template[] {
  const key = `${height}|${soft}`;
  let templates = drawn.get(key);
  if (!templates) {
    templates = Object.keys(DIGITS).map((digit) => draw(digit, height, soft));
    drawn.set(key, templates);
  }
  return templates;
}

/** Rows with bright ink in the right half of the line: digits have no tails, and the words are greyer. */
function findRows(grey: Float32Array): { top: number; height: number } {
  let peak = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = SIGNATURE_START; x < BORDER - 2; x++) {
      peak = Math.max(peak, grey[y * COLUMNS + x]!);
    }
  }
  let found = { top: DEFAULT_TOP, height: 0 };
  let start = -1;
  for (let y = 0; y <= ROWS; y++) {
    let ink = 0;
    for (let x = SIGNATURE_START; y < ROWS && x < BORDER - 2; x++) {
      if (grey[y * COLUMNS + x]! > peak * 0.6) ink++;
    }
    if (ink >= 2) {
      if (start < 0) start = y;
    } else {
      if (start >= 0 && y - start > found.height) found = { top: start, height: y - start };
      start = -1;
    }
  }
  return found.height >= 9 && found.height <= 18
    ? found
    : { top: DEFAULT_TOP, height: DEFAULT_HEIGHT };
}

interface Cell {
  digit: string;
  /** The digit that fits second best. */
  rival: string;
  /** How well the best digit fits (1 = exactly) and how far the second best is behind. */
  fit: number;
  margin: number;
  /** Brightest pixel. */
  level: number;
}

/** Finds the digit in `width` x `height` pixels of a picture. */
function matchDigit(
  grey: Float32Array,
  columns: number,
  x: number,
  top: number,
  templates: Template[],
): Cell {
  const { width, height } = templates[0]!;
  const lastRow = grey.length / columns - 1;
  const window = new Float32Array(width * height);
  let sum = 0;
  let squares = 0;
  let level = 0;
  for (let j = 0; j < height; j++) {
    const row = Math.min(lastRow, Math.max(0, top + j)) * columns;
    for (let i = 0; i < width; i++) {
      const value = grey[row + Math.min(columns - 1, x + i)]!;
      window[j * width + i] = value;
      sum += value;
      squares += value * value;
      if (value > level) level = value;
    }
  }
  const length = Math.sqrt(Math.max(1, squares - (sum * sum) / window.length));
  let digit = "";
  let rival = "";
  let first = -1;
  let second = -1;
  for (const template of templates) {
    let fit = 0;
    for (let i = 0; i < window.length; i++) fit += window[i]! * template.values[i]!;
    fit /= length;
    if (fit > first) {
      second = first;
      rival = digit;
      first = fit;
      digit = template.digit;
    } else if (fit > second) {
      second = fit;
      rival = template.digit;
    }
  }
  return { digit, rival, fit: first, margin: first - second, level };
}

/** The line at one place and size of its digits: which digit is best at each column. */
class DigitRow {
  readonly width: number;
  private readonly height: number;
  private readonly cells = new Map<number, Cell>();
  /** Grey of the empty card. */
  private readonly background: number;

  constructor(
    private readonly grey: Float32Array,
    private readonly templates: Template[],
    readonly top: number,
  ) {
    this.width = templates[0]!.width;
    this.height = templates[0]!.height;
    this.background = [...grey].sort((a, b) => a - b)[Math.floor(grey.length * 0.2)]!;
  }

  private rowStart(j: number): number {
    return Math.min(ROWS - 1, Math.max(0, this.top + j)) * COLUMNS;
  }

  at(x: number): Cell {
    let cell = this.cells.get(x);
    if (!cell) {
      cell = matchDigit(this.grey, COLUMNS, x, this.top, this.templates);
      this.cells.set(x, cell);
    }
    return cell;
  }

  /** Whether anything between two columns has at least `share` of the brightness of the digits, which is `level`. */
  hasInk(from: number, to: number, level: number, share: number): boolean {
    // On a dimmed card the background alone has a third of it: count from there.
    const floor = this.background > level * DIMMED_CONTRAST ? this.background : 0;
    const limit = floor + (level - floor) * share;
    for (let j = Math.round(this.height * 0.1); j < this.height * 0.9; j++) {
      const row = this.rowStart(j);
      for (let x = from; x < to; x++) if (this.grey[row + x]! > limit) return true;
    }
    return false;
  }

  /** A number stands between spaces. With ink right next to it, one of its digits is still missing. */
  standsAlone(from: number, to: number, level: number): boolean {
    return (
      !this.hasInk(from - 3, from, level, 0.45) &&
      !this.hasInk(from - 6, from, level, 0.85) &&
      (to >= BORDER || !this.hasInk(to, to + 3, level, 0.6))
    );
  }
}

/** The line in grey, with `density` points per pixel of the reference screenshots. */
function pictureOf(image: RgbaImage, line: Rect, density: number): Float32Array {
  const box = {
    x: line.x,
    y: line.y,
    width: (line.width * COLUMNS) / LINE_WIDTH,
    height: (line.height * ROWS) / LINE_HEIGHT,
  };
  const { data } = resample(image, box, COLUMNS * density, ROWS * density);
  const grey = new Float32Array(data.length / 4);
  // The darkest channel: the digits are white, the gold crest and the coloured border around them are not.
  for (let i = 0; i < grey.length; i++) {
    grey[i] = Math.min(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!);
  }
  return grey;
}

/**
 * Brightness of the right side of a digit compared to the left side, just above its middle: an 8 has a stroke on both
 * sides, a 6 is open on the right.
 */
function rightStroke(
  grey: Float32Array,
  columns: number,
  x: number,
  top: number,
  { width, height: rows }: Template,
): number {
  const height = rows / (1 + 2 * CLEAR);
  const first = Math.round(top + height * (CLEAR + 0.27));
  const last = top + height * (CLEAR + 0.4);
  const side = (from: number, to: number) => {
    let sum = 0;
    for (let y = first; y <= last; y++) {
      let peak = 0;
      for (let i = Math.round(x + width * from); i <= x + width * to; i++) {
        peak = Math.max(peak, grey[y * columns + i] ?? 0);
      }
      sum += peak;
    }
    return sum;
  };
  return side(0.65, 1) / Math.max(1, side(0, 0.35));
}

/**
 * Tells a 6 from an 8. On a small screenshot the opening of the 6 is blurred and the 8 can fit it slightly better, so
 * the lead of the 8 counts together with the stroke that the 6 does not have. On about 200 readings of real digits, at
 * several sizes, the sum was 0.026 at most for a 6 and 0.041 at least for an 8.
 */
function sixOrEight(cell: Cell, stroke: number): Cell {
  const lead = (cell.digit === "8" ? cell.margin : -cell.margin) + (stroke - 0.78) * 0.3;
  if (lead > 0.03 && lead < 0.038) return { ...cell, margin: 0 };
  return { ...cell, digit: lead <= 0.03 ? "6" : "8", margin: Math.max(cell.margin, SURE_MARGIN) };
}

/**
 * A second, closer look at a digit that was found: twice the size, and half a pixel around the place. A 6 and an 8
 * differ by a few pixels only.
 */
function lookCloser(
  grey: Float32Array,
  x: number,
  top: number,
  height: number,
  soft: number,
): Cell {
  let best: Cell | undefined;
  let stroke = 0;
  for (const grow of [-1, 0, 1]) {
    const templates = templatesFor(height * 2 + grow, soft * 2);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cell = matchDigit(grey, COLUMNS * 2, x * 2 + dx, top * 2 + dy, templates);
        if (cell.fit <= (best?.fit ?? -1)) continue;
        best = cell;
        stroke = rightStroke(grey, COLUMNS * 2, x * 2 + dx, top * 2 + dy, templates[0]!);
      }
    }
  }
  const pair = [best!.digit, best!.rival].sort().join("");
  return pair === "68" ? sixOrEight(best!, stroke) : best!;
}

export interface LineNumbers {
  rank: number;
  signature: number;
}

const valueOf = (digits: Cell[]) => Number(digits.map((d) => d.digit).join(""));

/** Size of the box compared to the one the stars point to. On a small screenshot a small change brings a digit out. */
const BOX_SIZES = [1, 1.012, 0.988];

/** The card under the finger is drawn a little smaller, around its own centre. */
const PRESSED = { size: 0.95, right: 0.025, up: 0.12 };

/** Both numbers of the line, or null when any digit is in doubt. */
export function readLineNumbers(image: RgbaImage, line: Rect): LineNumbers | null {
  for (const size of BOX_SIZES) {
    const box = { x: line.x, y: line.y, width: line.width * size, height: line.height * size };
    const numbers = readNumbersIn(image, box);
    if (numbers) return numbers;
  }
  return readNumbersIn(image, {
    x: line.x + line.width * PRESSED.right,
    y: line.y - line.height * PRESSED.up,
    width: line.width * PRESSED.size,
    height: line.height * PRESSED.size,
  });
}

function readNumbersIn(image: RgbaImage, line: Rect): LineNumbers | null {
  const grey = pictureOf(image, line, 1);
  const rows = findRows(grey);
  const soft = Math.round(Math.max(0.3, (0.28 * LINE_WIDTH) / line.width) * 10) / 10;

  let best:
    { score: number; digits: Cell[]; places: number[]; row: DigitRow; height: number } | undefined;
  for (const grow of [-1, 0, 1]) {
    const height = rows.height + grow;
    const templates = templatesFor(height, soft);
    const top = Math.floor(rows.top + rows.height / 2 - templates[0]!.height / 2);
    for (const row of [
      new DigitRow(grey, templates, top),
      new DigitRow(grey, templates, top + 1),
    ]) {
      for (let last = SIGNATURE_START; last + row.width <= COLUMNS - 4; last++) {
        const digits: Cell[] = [];
        const places: number[] = [];
        let score = 0;
        let x = last;
        for (let count = 0; count < 3; count++) {
          if (count > 0) {
            // The step is not a whole number of pixels: take the best of three places.
            const step = Math.round(x - ADVANCE * height);
            x = [step, step - 1, step + 1].reduce((a, b) =>
              row.at(b).fit > row.at(a).fit ? b : a,
            );
          }
          const cell = row.at(x);
          if (cell.fit < MIN_FIT || cell.level < (digits[0]?.level ?? 0) * 0.8) break;
          digits.unshift(cell);
          places.unshift(x);
          score += cell.fit - 0.5;
          if (
            score > (best?.score ?? 0) &&
            valueOf(digits) <= 200 &&
            row.standsAlone(x, last + row.width, cell.level)
          ) {
            best = { score, digits: [...digits], places: [...places], row, height };
          }
        }
      }
    }
  }
  if (!best) return null;

  const { row, places, height } = best;
  // A blurred digit can go unseen: 140 must not become 40. Where one would stand there has to be nothing like it.
  if (places.length < 3) {
    const before = Math.round(places[0]! - ADVANCE * height);
    for (let x = before - 2; x <= before + 2; x++) if (row.at(x).fit >= MISSED_FIT) return null;
  }
  const level = Math.min(...best.digits.map((d) => d.level));
  // The signature ends the line. With more ink after it, a piece of a word was taken for a digit.
  if (row.hasInk(places[places.length - 1]! + row.width, BORDER - 2, level, 0.8)) return null;
  let rank: { fit: number; x: number } | undefined;
  for (let x = RANK_START; x + row.width < places[0]!; x++) {
    const cell = row.at(x);
    if (cell.fit <= (rank?.fit ?? 0) || cell.level < level * 0.8) continue;
    if (row.standsAlone(x, x + row.width, cell.level)) rank = { fit: cell.fit, x };
  }
  if (!rank) return null;

  const close = pictureOf(image, line, 2);
  const digits = [rank.x, ...places].map((x) => lookCloser(close, x, row.top, height, soft));
  if (!digits.every((d) => d.fit >= SURE_FIT && d.margin >= SURE_MARGIN)) return null;
  const rankValue = valueOf(digits.slice(0, 1));
  const signature = valueOf(digits.slice(1));
  return rankValue >= 1 && rankValue <= 6 && signature <= 200
    ? { rank: rankValue, signature }
    : null;
}

/** The digit in the ascension crest is bolder and wider than those of the line. */
const CREST_LOOK: Look = { pen: 0.19, stretch: 1.15 };
/** On real screenshots the right digit fits 0.8 or more; a blurred 3 can look like a 4, at 0.65. */
const SURE_CREST_FIT = 0.75;
const CREST_DENSITY = 2;
const CREST_BOX = { width: 14, height: 17 };
const crestTemplates = new Map<string, Template[]>();

/** Which of `digits` is in the ascension crest, or null when two of them fit about as well. */
export function readCrestDigit(image: RgbaImage, box: Rect, digits: string): number | null {
  const columns = CREST_BOX.width * CREST_DENSITY;
  const { data } = resample(image, box, columns, CREST_BOX.height * CREST_DENSITY);
  const grey = new Float32Array(data.length / 4);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = Math.min(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!);
  }
  const soft = Math.round(Math.max(0.6, (0.6 * CREST_BOX.width) / box.width) * 10) / 10;
  let best: Cell | undefined;
  for (const height of [15, 16, 17]) {
    const key = `${digits}|${height}|${soft}`;
    let templates = crestTemplates.get(key);
    if (!templates) {
      templates = [...digits].map((digit) => draw(digit, height, soft, CREST_LOOK));
      crestTemplates.set(key, templates);
    }
    const { width, height: rows } = templates[0]!;
    for (let top = 4; top + rows <= CREST_BOX.height * CREST_DENSITY - 3; top++) {
      for (let x = 2; x + width <= columns - 2; x++) {
        const cell = matchDigit(grey, columns, x, top, templates);
        if (cell.fit > (best?.fit ?? 0)) best = cell;
      }
    }
  }
  return best && best.fit >= SURE_CREST_FIT && best.margin >= 0.05 ? Number(best.digit) : null;
}
