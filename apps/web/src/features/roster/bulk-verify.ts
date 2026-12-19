import { maxRankFor, maxSignatureFor } from "./schema";

/** An entry as the bulk edit sees it. */
export interface VerifiableEntry {
  id: number;
  stars: number;
  rankEstimated: boolean;
  signatureEstimated: boolean;
}

export interface BulkVerifyInput {
  /** Set this rank on every entry whose rank is a guess. Left out: the rank stays as it is. */
  rank?: number | undefined;
  /** Same for the signature. */
  signature?: number | undefined;
  /** Mark the guesses as correct without changing a number. */
  confirm: boolean;
}

export interface BulkVerifyChange {
  ids: number[];
  /** New value, or undefined to keep the stored one. */
  rank: number | undefined;
  signature: number | undefined;
  /** Clear the "to verify" flag of the rank and of the signature. */
  clearRank: boolean;
  clearSignature: boolean;
}

/**
 * Works out what to write: one change per star level (so one query each), because the highest rank
 * and signature depend on the rarity. A value above the maximum is lowered to it. Only numbers
 * that are guesses are touched; whatever was typed or read stays.
 */
export function planBulkVerify(
  entries: readonly VerifiableEntry[],
  input: BulkVerifyInput,
): BulkVerifyChange[] {
  const byStars = new Map<number, VerifiableEntry[]>();
  for (const entry of entries) {
    const list = byStars.get(entry.stars) ?? [];
    list.push(entry);
    byStars.set(entry.stars, list);
  }
  const changes: BulkVerifyChange[] = [];
  for (const [stars, list] of byStars) {
    const rankIds = list.filter((e) => e.rankEstimated).map((e) => e.id);
    const signatureIds = list.filter((e) => e.signatureEstimated).map((e) => e.id);
    if (input.rank !== undefined || input.confirm) {
      if (rankIds.length > 0) {
        changes.push({
          ids: rankIds,
          rank: input.rank === undefined ? undefined : Math.min(input.rank, maxRankFor(stars)),
          signature: undefined,
          clearRank: true,
          clearSignature: false,
        });
      }
    }
    if (input.signature !== undefined || input.confirm) {
      if (signatureIds.length > 0) {
        changes.push({
          ids: signatureIds,
          rank: undefined,
          signature:
            input.signature === undefined
              ? undefined
              : Math.min(input.signature, maxSignatureFor(stars)),
          clearRank: false,
          clearSignature: true,
        });
      }
    }
  }
  return changes;
}
