import type { VideoChampion, VideoView } from "./types";

import { compactName } from "@mcoc/ui/lib/champion-match";

/** A defender with the videos filmed against it. */
export interface DefenderGroup {
  defender: VideoChampion;
  videos: VideoView[];
  /** Nodes it was filmed on, ascending. */
  nodes: number[];
}

/** Words that mean nothing in a search like "strange vs hulkling node 3". */
const FILLER = new Set(["vs", "versus", "node", "n", "season", "s", "tier", "t"]);

/**
 * Videos that match a search: every word has to match the defender or the counter (ignoring case,
 * accents and spaces), and a number has to be the node ("strange hulkling node 3" or "strange 3").
 */
export function searchVideos(videos: readonly VideoView[], query: string): VideoView[] {
  const words = query
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((word) => word && !FILLER.has(word));
  if (words.length === 0) return [...videos];
  return videos.filter((video) => {
    const names = `${compactName(video.defender.name)}|${compactName(video.counter.name)}`;
    return words.every((word) =>
      /^\d+$/.test(word) ? video.node === Number(word) : names.includes(compactName(word)),
    );
  });
}

/** The one node a search asks for, with the node filter or a number in the text, else null. */
export function searchedNode(query: string, nodeFilter: string): number | null {
  const numbers = query.split(/[\s,]+/).filter((word) => /^\d+$/.test(word));
  const nodes = new Set([...(nodeFilter ? [nodeFilter] : []), ...numbers].map(Number));
  return nodes.size === 1 ? [...nodes][0]! : null;
}

/** Groups videos by defender, the defender with the most videos first, then by name. */
export function groupByDefender(videos: readonly VideoView[]): DefenderGroup[] {
  const groups = new Map<number, DefenderGroup>();
  for (const video of videos) {
    const group = groups.get(video.defender.id) ?? {
      defender: video.defender,
      videos: [],
      nodes: [],
    };
    group.videos.push(video);
    if (!group.nodes.includes(video.node)) group.nodes.push(video.node);
    groups.set(video.defender.id, group);
  }
  return [...groups.values()]
    .map((group) => ({ ...group, nodes: group.nodes.sort((a, b) => a - b) }))
    .sort(
      (a, b) => b.videos.length - a.videos.length || a.defender.name.localeCompare(b.defender.name),
    );
}
