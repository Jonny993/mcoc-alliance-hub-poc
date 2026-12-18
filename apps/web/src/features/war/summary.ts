import type { WarBattlegroupPlan } from "@mcoc/db/schema";

import { pathLabel } from "./map";

export interface PlayerSummary {
  name: string;
  nodes: number[];
  path: string | undefined;
  /** Distinct attackers the player brings, in node order. */
  attackers: string[];
}

export interface BattlegroupSummary {
  /** Nodes with a defender placed. */
  defenders: number;
  /** Nodes with a defender but no player yet. */
  unassigned: number[];
  players: PlayerSummary[];
  complete: boolean;
}

export function summarizeBattlegroup(bg: WarBattlegroupPlan): BattlegroupSummary {
  const entries = Object.entries(bg.nodes)
    .map(([key, node]) => ({ number: Number(key), node }))
    .sort((a, b) => a.number - b.number);

  const byPlayer = new Map<string, PlayerSummary>();
  for (const { number, node } of entries) {
    if (!node.player) continue;
    const key = node.player.toLocaleLowerCase("en");
    const player = byPlayer.get(key) ?? {
      name: node.player,
      nodes: [],
      path: undefined,
      attackers: [],
    };
    player.nodes.push(number);
    if (node.attacker && !player.attackers.includes(node.attacker))
      player.attackers.push(node.attacker);
    byPlayer.set(key, player);
  }
  const players = [...byPlayer.values()]
    .map((player) => ({ ...player, path: pathLabel(player.nodes) }))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

  const withDefender = entries.filter(({ node }) => node.defender);
  const unassigned = withDefender.filter(({ node }) => !node.player).map(({ number }) => number);
  return {
    defenders: withDefender.length,
    unassigned,
    players,
    complete: withDefender.length > 0 && unassigned.length === 0,
  };
}
