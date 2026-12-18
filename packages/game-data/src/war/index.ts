import { TIER_1_NODES } from "./tier-1";
import type { WarNode, WarTier } from "./types";

export type { WarNode, WarNodeAbility, WarTier } from "./types";

/** Node lists entered so far. Tiers 2 and 3 are not entered yet. */
const WAR_NODES_BY_TIER: Partial<Record<WarTier, readonly WarNode[]>> = {
  1: TIER_1_NODES,
};

/** Tiers whose node list is available, in ascending order. */
export function availableWarTiers(): WarTier[] {
  return (Object.keys(WAR_NODES_BY_TIER).map(Number) as WarTier[]).sort((a, b) => a - b);
}

/** Returns the node list of a tier. Throws for a tier whose nodes are not entered yet. */
export function getWarNodes(tier: WarTier): readonly WarNode[] {
  const nodes = WAR_NODES_BY_TIER[tier];
  if (!nodes) {
    throw new Error(`No war nodes are entered for tier ${tier}`);
  }
  return nodes;
}
