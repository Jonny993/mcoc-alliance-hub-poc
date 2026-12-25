import type { ImportedCard } from "@mcoc/roster-import";

import type { AscensionLimits } from "@/features/game/limits";

import {
  defaultRankFor,
  maxAscensionFor,
  maxRankFor,
  maxSignatureFor,
  rosterInputSchema,
  starsAllowed,
} from "../schema";
import type { ChampionOption } from "../types";

/** One line of the review screen: what was read, ready to be corrected before saving. */
export interface ReviewRow {
  /** Stable key for React; survives edits. */
  key: string;
  championId: number | null;
  /** Other champions the portrait looked like, best first. */
  alternatives: number[];
  stars: number;
  rank: number;
  signature: number;
  ascension: number;
  /** The rank (or signature) was not on any screenshot: it is the usual value, still to verify. */
  rankEstimated: boolean;
  signatureEstimated: boolean;
  /** Silver stars, when a My Champions screenshot showed the card. */
  awakened: boolean | null;
  /** How many screenshots showed this card. */
  seen: number;
  /** Things the user should look at; empty when the card was read with confidence. */
  notes: string[];
  /** The card as it looked in the screenshot (a small picture), to compare with the champion guessed. */
  picture?: string | undefined;
}

const NOTE_TEXT: Record<string, string> = {
  unreadable: "Some values could not be read; check rank and signature.",
  clipped: "The card is cut off by the screen edge; check the values.",
  "low-confidence": "Not sure which champion this is; check the portrait.",
  conflict: "Screenshots disagree on the values; check them.",
  "ascension-unknown": "The ascension could not be read; check it.",
  "ascension-doubt": "The ascension looks like A3, but the picture is small; check it.",
};

/** Champion ids travel through the importer as strings. */
export function championIdOf(id: string | null | undefined): number | null {
  if (!id) return null;
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

/** Turns what the importer read into editable rows, with values the rules of the roster accept. */
export function toReviewRows(
  cards: readonly ImportedCard[],
  champions: readonly ChampionOption[],
  limits: AscensionLimits,
  pictures?: ReadonlyMap<ImportedCard, string>,
): ReviewRow[] {
  const byId = new Map(champions.map((c) => [c.id, c]));
  const rows = cards.map((card, index): ReviewRow => {
    const championId = championIdOf(card.championId);
    const champion = championId === null ? undefined : byId.get(championId);
    const notes = card.issues
      .map((issue) => NOTE_TEXT[issue])
      .filter((n): n is string => Boolean(n));
    const rank = card.rank ?? defaultRankFor(card.stars);
    // Gold stars are a signature of 0 that was read; anything else that is missing is a guess.
    const signatureRead = card.signature !== null || card.awakened === false;
    const signature = card.signature ?? (card.awakened === false ? 0 : maxSignatureFor(card.stars));
    const ascension = card.ascension ?? 0;
    // Values the rules do not allow are pulled to the nearest allowed one, and flagged.
    const clamped = {
      rank: Math.min(rank, maxRankFor(card.stars)),
      signature: Math.min(signature, maxSignatureFor(card.stars)),
      ascension: Math.min(ascension, maxAscensionFor(card.stars, limits)),
    };
    if (
      clamped.rank !== rank ||
      clamped.signature !== signature ||
      clamped.ascension !== ascension
    ) {
      notes.push(`The values read are not possible at ${card.stars}★ and were adjusted.`);
    }
    return {
      key: `${index}`,
      championId: champion ? championId : null,
      alternatives: card.alternatives
        .map(championIdOf)
        .filter((id): id is number => id !== null && byId.has(id)),
      stars: card.stars,
      ...clamped,
      rankEstimated: card.rank === null,
      signatureEstimated: !signatureRead,
      awakened: card.awakened,
      seen: card.seen,
      notes,
      picture: pictures?.get(card) || undefined,
    };
  });
  // Cards that need a look first, then the strongest champions.
  rows.sort((a, b) => Number(b.notes.length > 0) - Number(a.notes.length > 0) || b.stars - a.stars);
  return groupRelated(rows, byId);
}

/**
 * Puts cards that belong together one under the other: the same champion at the same rarity, and a card
 * that was hard to recognise right before the champion it looks like (when that one is also in the list).
 */
function groupRelated(rows: ReviewRow[], byId: ReadonlyMap<number, ChampionOption>): ReviewRow[] {
  const keyOf = (stars: number, championId: number) => `${championId}|${stars}`;
  const indexes = new Map<string, number[]>();
  rows.forEach((row, i) => {
    if (row.championId === null) return;
    const key = keyOf(row.stars, row.championId);
    indexes.set(key, [...(indexes.get(key) ?? []), i]);
  });
  const placed = new Set<number>();
  const out: ReviewRow[] = [];
  for (const [i, row] of rows.entries()) {
    if (placed.has(i)) continue;
    placed.add(i);
    out.push(row);
    if (row.championId !== null) {
      for (const j of indexes.get(keyOf(row.stars, row.championId)) ?? []) {
        if (placed.has(j)) continue;
        placed.add(j);
        out.push(rows[j]!);
      }
    }
    if (row.notes.length === 0) continue;
    for (const alternative of row.alternatives) {
      for (const j of indexes.get(keyOf(row.stars, alternative)) ?? []) {
        if (placed.has(j)) continue;
        placed.add(j);
        out.push(rows[j]!);
        row.notes.push(
          `It could be ${byId.get(alternative)?.name ?? "the champion"} just below: check they are different cards.`,
        );
      }
    }
  }
  return out;
}

/**
 * Puts what needs attention on top: cards with a problem (red) first, then the ones to double check
 * (violet), then the rest. Cards that belong together stay together, and the order inside each band is kept.
 */
export function orderByAttention(
  rows: readonly ReviewRow[],
  memberId: number,
  champions: readonly ChampionOption[],
  limits: AscensionLimits,
): ReviewRow[] {
  const dupes = duplicateKeys(rows);
  const bandOf = (row: ReviewRow): number => {
    const key = `${row.championId}|${row.stars}`;
    if (rowProblem(row, memberId, champions, limits) || (row.championId !== null && dupes.has(key)))
      return 0;
    return row.notes.length > 0 ? 1 : 2;
  };
  const bands: number[] = [];
  const keyBand = new Map<string, number>();
  rows.forEach((row, i) => {
    let band = bandOf(row);
    const key = `${row.championId}|${row.stars}`;
    // A row shown under a doubtful look-alike stays under it.
    if (i > 0 && rows[i - 1]!.notes.some((n) => n.includes("just below")))
      band = Math.min(band, bands[i - 1]!);
    if (row.championId !== null) {
      band = Math.min(band, keyBand.get(key) ?? band);
      keyBand.set(key, band);
    }
    bands.push(band);
  });
  return rows
    .map((row, i) => ({
      row,
      i,
      band:
        row.championId !== null
          ? (keyBand.get(`${row.championId}|${row.stars}`) ?? bands[i]!)
          : bands[i]!,
    }))
    .sort((a, b) => a.band - b.band || a.i - b.i)
    .map((x) => x.row);
}

/** The first problem that would stop this row from being saved, or `undefined`. */
export function rowProblem(
  row: ReviewRow,
  memberId: number,
  champions: readonly ChampionOption[],
  limits: AscensionLimits,
): string | undefined {
  if (row.championId === null) return "Pick the champion.";
  const champion = champions.find((c) => c.id === row.championId);
  if (!champion) return "That champion does not exist.";
  if (!starsAllowed(row.stars, champion.maxRarity)) {
    return `${champion.name} is not available at ${row.stars}★ (maximum ${champion.maxRarity}★).`;
  }
  const parsed = rosterInputSchema(limits).safeParse({
    memberId,
    championId: row.championId,
    stars: row.stars,
    rank: row.rank,
    signature: row.signature,
    ascension: row.ascension,
  });
  return parsed.success ? undefined : parsed.error.issues[0]?.message;
}

/** Keys (`championId|stars`) used by more than one row: they would overwrite each other. */
export function duplicateKeys(rows: readonly ReviewRow[]): Set<string> {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const row of rows) {
    if (row.championId === null) continue;
    const key = `${row.championId}|${row.stars}`;
    if (seen.has(key)) dupes.add(key);
    seen.add(key);
  }
  return dupes;
}

export interface ImportSummary {
  create: number;
  update: number;
  invalid: number;
}

/** How many rows would add a new entry, update an existing one, or need fixing (invalid, or a duplicate). */
export function summarize(
  rows: readonly ReviewRow[],
  existing: readonly { championId: number; stars: number }[],
  memberId: number,
  champions: readonly ChampionOption[],
  limits: AscensionLimits,
): ImportSummary {
  const have = new Set(existing.map((e) => `${e.championId}|${e.stars}`));
  const summary: ImportSummary = { create: 0, update: 0, invalid: 0 };
  const counted = new Set<string>();
  for (const row of rows) {
    if (rowProblem(row, memberId, champions, limits)) {
      summary.invalid++;
      continue;
    }
    const key = `${row.championId}|${row.stars}`;
    if (counted.has(key)) {
      // The same champion and rarity twice: one of them has to go.
      summary.invalid++;
      continue;
    }
    counted.add(key);
    if (have.has(key)) summary.update++;
    else summary.create++;
  }
  return summary;
}

export interface ScreenshotReport {
  /** Which screenshots gave no card at all: the list is not complete. */
  missed?: string | undefined;
  /** How many cards each screenshot gave, when there are several. */
  counts?: string | undefined;
}

/** What to tell about the screenshots themselves, so a short list is never a surprise. */
export function screenshotReport(
  names: readonly string[],
  cardsPerScreenshot: readonly number[],
): ScreenshotReport {
  if (names.length < 2) return {};
  const missed = names.flatMap((name, i) =>
    cardsPerScreenshot[i] ? [] : [`screenshot ${i + 1} (${name})`],
  );
  return {
    missed:
      missed.length > 0
        ? `No cards could be read from ${missed.join(", ")}, so those champions are missing below.`
        : undefined,
    counts: `Cards per screenshot: ${cardsPerScreenshot.join(", ")}. Repeated cards are counted once.`,
  };
}
