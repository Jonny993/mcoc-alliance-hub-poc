import type { Candidate } from "@mcoc/roster-import";

import type { NodeReading, NodeState, Sighting } from "./types";

/** How many of the best candidates of each frame take part in the vote. */
export const VOTE_DEPTH = 10;
/** The best-looking sightings of a node are enough; more only add the same pixels again. */
const MAX_SIGHTINGS = 10;
/** A node seen in fewer frames than this is never "sure". */
export const MIN_SIGHTINGS_SURE = 3;
export const MIN_SCORE_SURE = 0.45;
export const MIN_MARGIN_SURE = 0.04;
/** Below this the best guess is noise, the node counts as not read. */
export const MIN_SCORE_ANY = 0.3;

export interface Vote {
  candidates: Candidate[];
  used: number;
}

/**
 * Combines the guesses of every frame that showed a node. Each frame votes with its best few candidates;
 * a champion missing from a frame's list gets that list's lowest score, so a champion that is always near
 * the top beats one that was first once. Frames are weighted by how confident their own best guess was,
 * which quietly drops frames where the card was covered.
 */
export function voteForNode(sightings: readonly Sighting[]): Vote {
  const usable = sightings
    .filter((s) => s.candidates.length > 0)
    .sort((a, b) => b.candidates[0]!.score - a.candidates[0]!.score)
    .slice(0, MAX_SIGHTINGS);
  if (usable.length === 0) return { candidates: [], used: 0 };
  const ids = new Set<string>();
  for (const s of usable) for (const c of s.candidates.slice(0, VOTE_DEPTH)) ids.add(c.id);
  let weightSum = 0;
  const totals = new Map<string, number>();
  for (const s of usable) {
    const list = s.candidates.slice(0, VOTE_DEPTH);
    const floor = list[list.length - 1]!.score;
    const weight = Math.max(0.01, s.candidates[0]!.score) ** 2;
    weightSum += weight;
    const byId = new Map(list.map((c) => [c.id, c.score]));
    for (const id of ids) totals.set(id, (totals.get(id) ?? 0) + weight * (byId.get(id) ?? floor));
  }
  const candidates = [...totals.entries()]
    .map(([id, total]) => ({ id, score: total / weightSum }))
    .sort((a, b) => b.score - a.score);
  return { candidates, used: usable.length };
}

export function stateOf(vote: Vote, sightings: number): NodeState {
  const [first, second] = vote.candidates;
  if (!first || first.score < MIN_SCORE_ANY) return "missing";
  const margin = first.score - (second?.score ?? 0);
  if (
    sightings >= MIN_SIGHTINGS_SURE &&
    first.score >= MIN_SCORE_SURE &&
    margin >= MIN_MARGIN_SURE
  ) {
    return "sure";
  }
  return "doubt";
}

export function readingFor(node: number, sightings: readonly Sighting[]): NodeReading {
  const vote = voteForNode(sightings);
  const best = [...sightings]
    .filter((s) => s.candidates.length > 0)
    .sort((a, b) => b.candidates[0]!.score - a.candidates[0]!.score)[0];
  return {
    node,
    state: stateOf(vote, sightings.length),
    candidates: vote.candidates.slice(0, 8),
    sightings: sightings.length,
    preview: best?.portrait ?? null,
    previewFrame: best?.frame ?? null,
  };
}
