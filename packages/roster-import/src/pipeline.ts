import { readAscension } from "./ascension";
import { readClassIcon } from "./class-icon";
import { prepareForOcr } from "./image";
import { battleDeckAnySizeLayout, battleDeckLayout } from "./layouts/battle-deck";
import { myChampionsLayout } from "./layouts/my-champions";
import type { NamedChampion } from "./names";
import { readMyChampionsCard } from "./read-my-champions";
import { parseRankLine } from "./parse";
import { fixSlashedZeros } from "./zeros";
import { fingerprint, type PortraitIndex } from "./portrait-index";
import type { CardGeometry, CardLayout, CardReading, RgbaImage, TextReader } from "./types";

export interface ReadOptions {
  reader: TextReader;
  portraits: PortraitIndex;
  /** Champion names, to read the My Champions screen (it prints the name). */
  champions?: NamedChampion[];
  /** Layouts to try, in order. The first one that finds cards wins. */
  layouts?: CardLayout[];
  /** Index of this screenshot in the batch; lets the merge tell two screenshots apart. */
  sourceIndex?: number;
  /** Called after each card, for a progress bar. */
  onProgress?: (done: number, total: number) => void;
}

/**
 * The order matters. On a Battle Deck screenshot that is slightly brighter or smaller than usual (as a phone
 * can deliver it) the My Champions layout may find a few cards that are not there, so the Battle Deck, which
 * measures the stars reliably, goes first.
 */
export const defaultLayouts: CardLayout[] = [
  battleDeckLayout,
  myChampionsLayout,
  battleDeckAnySizeLayout,
];

/** Puts the zeros back into the digits after "Sig." */
function correctZeros(image: RgbaImage, card: CardGeometry, text: string): string {
  const match = /^(.*Sig\D*)(\d+)\s*$/.exec(text);
  if (!match) return text;
  return match[1]! + fixSlashedZeros(image, card.rankLine, match[2]!);
}

const OCR_SCALES = [2, 1.5, 3, 2.5];

/**
 * The game draws zeros with a slash, which the OCR sometimes takes for an 8 or a 9.
 * Read the line at a few sizes and keep the answer most readings agree on;
 * impossible values (a signature above 200) are thrown away first.
 */
async function readRankLine(image: RgbaImage, card: CardGeometry, reader: TextReader) {
  const votes = new Map<string, { count: number; text: string; rank: number; signature: number }>();
  let firstText = "";
  for (const scale of OCR_SCALES) {
    const text = await reader.read(prepareForOcr(image, card.rankLine, scale), {
      whitelist: "RankSig.0123456789 ",
    });
    if (!firstText) firstText = text;
    const parsed = parseRankLine(correctZeros(image, card, text));
    if (parsed.rank === null || parsed.signature === null) {
      // Text faded out by an overlay: the first read is empty, more reads will not help.
      if (!/\d/.test(text) && votes.size === 0 && scale === OCR_SCALES[1]) break;
      continue;
    }
    const key = `${parsed.rank}|${parsed.signature}`;
    const entry = votes.get(key) ?? {
      count: 0,
      text,
      rank: parsed.rank,
      signature: parsed.signature,
    };
    entry.count++;
    votes.set(key, entry);
    // Two agreeing reads are enough.
    if (entry.count >= 2) break;
  }
  const best = [...votes.values()].sort((a, b) => b.count - a.count)[0];
  if (best) return { rankLineText: best.text, rank: best.rank, signature: best.signature };
  const fallback = parseRankLine(firstText);
  return { rankLineText: firstText, ...fallback };
}

async function readCard(
  image: RgbaImage,
  card: CardGeometry,
  options: ReadOptions,
): Promise<CardReading> {
  const { reader, portraits } = options;
  if (card.layout === "my-champions") {
    return readMyChampionsCard(image, card, {
      reader,
      portraits,
      sourceIndex: options.sourceIndex,
      ...(options.champions ? { champions: options.champions } : {}),
    });
  }
  const { rankLineText, rank, signature } = await readRankLine(image, card, reader);
  const championClass =
    card.classIcon && !card.clipped ? readClassIcon(image, card.classIcon) : null;
  let ascension: number | null = 0;
  if (card.ascensionCrest && card.ascensionDigit && !card.clipped) {
    ascension = await readAscension(image, card.ascensionCrest, card.ascensionDigit, reader);
  } else if (card.clipped) {
    ascension = null;
  }
  // Text faded out by an overlay (the bottom row on some screens): nothing below the stars can be trusted.
  if (rank === null && signature === null) ascension = null;
  return {
    layout: card.layout,
    stars: card.stars,
    rank,
    signature,
    ascension,
    championClass,
    candidates: portraits.match(image, card.portrait, { championClass, limit: 3 }),
    rankLineText,
    clipped: card.clipped,
    box: card.portrait,
    fingerprint: fingerprint(image, card.portrait),
    sourceIndex: options.sourceIndex,
  };
}

/** Reads every card found in one screenshot. */
export async function readScreenshot(
  image: RgbaImage,
  options: ReadOptions,
): Promise<CardReading[]> {
  for (const layout of options.layouts ?? defaultLayouts) {
    const cards = layout.detect(image);
    if (cards.length === 0) continue;
    const readings: CardReading[] = [];
    for (const card of cards) {
      readings.push(await readCard(image, card, options));
      options.onProgress?.(readings.length, cards.length);
    }
    return readings;
  }
  return [];
}
