/** Alliance War tier. Tiers 2 and 3 are planned but their node lists are not entered yet. */
export type WarTier = 1 | 2 | 3;

/** One ability printed on a war node (a Defender effect or a Passive). */
export interface WarNodeAbility {
  /** Name as printed, including any level suffix. */
  readonly title: string;
  /** Effect text as printed. */
  readonly effect: string;
}

/** One node of the war map for a given tier. */
export interface WarNode {
  /** Node number on the map, from 1 to the size of the tier's map. */
  readonly id: number;
  readonly abilities: readonly WarNodeAbility[];
}
