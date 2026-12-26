import { ascensionLabel } from "./schema";
import type { OwnedEntry } from "./types";

/** The entry a new one would overwrite: the same champion at the same stars. */
export function findOwned(
  existing: readonly OwnedEntry[],
  championId: number,
  stars: number,
): OwnedEntry | undefined {
  return existing.find((entry) => entry.championId === championId && entry.stars === stars);
}

/** The same champion at other stars, highest first. */
export function findOtherRarities(
  existing: readonly OwnedEntry[],
  championId: number,
  stars: number,
): OwnedEntry[] {
  return existing
    .filter((entry) => entry.championId === championId && entry.stars !== stars)
    .sort((a, b) => b.stars - a.stars);
}

/** "R5 · sig 200 · A3"; a champion that is not ascended has no last part. */
export function ownedSummary({ rank, signature, ascension }: OwnedEntry): string {
  const parts = [`R${rank}`, `sig ${signature}`];
  if (ascension > 0) parts.push(ascensionLabel(ascension));
  return parts.join(" · ");
}
