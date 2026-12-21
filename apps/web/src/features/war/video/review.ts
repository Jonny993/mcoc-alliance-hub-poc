import type { NodeReading, NodeState } from "@mcoc/war-video";

/** Champions offered as quick choices for a node. */
export const SUGGESTION_COUNT = 4;
export const NODE_COUNT = 50;

/** One node on the review screen. */
export interface VideoReviewRow {
  node: number;
  /** How sure the reading is: sure (green), doubt (violet) or missing (red). */
  state: NodeState;
  /** Frames that showed the node. */
  sightings: number;
  /** Best guesses (champion ids), best first. */
  suggestions: number[];
  /** What will be saved: the champion picked, or null to leave the node as it is. */
  chosen: number | null;
  /** The defender already on the node, if any. */
  existing: number | null;
  /** The node's picture in the video, as a data address, to check the guess by eye. */
  picture: string;
}

/**
 * One row for each of the 50 nodes. A node that was never read stays empty (red); the others start on
 * the best guess, which the officer confirms or changes.
 */
export function toVideoRows(
  readings: readonly NodeReading[],
  existing: ReadonlyMap<number, number>,
  pictures: ReadonlyMap<number, string>,
): VideoReviewRow[] {
  const byNode = new Map(readings.map((r) => [r.node, r]));
  const rows: VideoReviewRow[] = [];
  for (let node = 1; node <= NODE_COUNT; node++) {
    const reading = byNode.get(node);
    const suggestions = (reading?.candidates ?? [])
      .slice(0, SUGGESTION_COUNT)
      .map((c) => Number(c.id))
      .filter((id) => Number.isInteger(id));
    const state: NodeState = reading && suggestions.length > 0 ? reading.state : "missing";
    rows.push({
      node,
      state,
      sightings: reading?.sightings ?? 0,
      suggestions,
      chosen: state === "missing" ? null : (suggestions[0] ?? null),
      existing: existing.get(node) ?? null,
      picture: pictures.get(node) ?? "",
    });
  }
  return rows;
}

/** Champions picked on more than one node: the opposing alliance may do it, but it is worth a second look. */
export function duplicateNodes(rows: readonly VideoReviewRow[]): Map<number, number[]> {
  const byChampion = new Map<number, number[]>();
  for (const row of rows) {
    if (row.chosen === null) continue;
    byChampion.set(row.chosen, [...(byChampion.get(row.chosen) ?? []), row.node]);
  }
  const duplicates = new Map<number, number[]>();
  for (const nodes of byChampion.values()) {
    if (nodes.length < 2) continue;
    for (const node of nodes) duplicates.set(node, nodes);
  }
  return duplicates;
}

/** Red first (nothing chosen), then violet (a guess to check), then the sure ones, each in node order. */
export function orderByAttention(rows: readonly VideoReviewRow[]): VideoReviewRow[] {
  const rank = (row: VideoReviewRow): number => {
    if (row.chosen === null) return 0;
    return row.state === "sure" ? 2 : 1;
  };
  return [...rows].sort((a, b) => rank(a) - rank(b) || a.node - b.node);
}

export interface VideoSummary {
  /** Nodes that will be saved. */
  toSave: number;
  /** Nodes left empty (not read and not picked). */
  empty: number;
  /** Nodes whose current defender would be replaced by a different champion. */
  replaced: number;
}

export function summarizeVideo(rows: readonly VideoReviewRow[]): VideoSummary {
  let toSave = 0;
  let empty = 0;
  let replaced = 0;
  for (const row of rows) {
    if (row.chosen === null) {
      empty++;
      continue;
    }
    toSave++;
    if (row.existing !== null && row.existing !== row.chosen) replaced++;
  }
  return { toSave, empty, replaced };
}

/** The `defenders` field of the save action. */
export function defendersPayload(rows: readonly VideoReviewRow[]): string {
  return JSON.stringify(
    rows
      .filter((row) => row.chosen !== null)
      .map((row) => ({ node: row.node, championId: row.chosen })),
  );
}
