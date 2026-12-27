import { sql } from "drizzle-orm";
import {
  date,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { championClass, champions } from "./catalog";

/**
 * Maximum base stats of a champion, from the community data the weekly refresh reads. One row per
 * champion; ranks are worked out when shown, by comparing with the other rows.
 */
export const championStats = pgTable("champion_stats", {
  championId: integer()
    .primaryKey()
    .references(() => champions.id, { onDelete: "cascade" }),
  attack: integer().notNull().default(0),
  health: integer().notNull().default(0),
  critRate: integer().notNull().default(0),
  critDamage: integer().notNull().default(0),
  armor: integer().notNull().default(0),
  block: integer().notNull().default(0),
  critResist: integer().notNull().default(0),
  physicalResist: integer().notNull().default(0),
  energyResist: integer().notNull().default(0),
  /** What to focus on when picking stats, by name ("Special Damage"); null when unknown. */
  /** Tower rating (30, 35 or 40); null when the source has none. */
  tower: smallint(),
  /** The kit text with the ability, immunity and reaction tiles built from it. */
  kit: jsonb().$type<Kit | null>(),
  /** How to play, as the source writes it; null when it has none. */
  howToPlay: jsonb().$type<RotationBlock[] | null>(),
  /**
   * The hits of the basic attacks, one list per attack (M1, L1 to L4, M2, H): "CP" is a contact
   * hit with physical damage, "PE" a projectile hit with energy damage.
   */
  hits: jsonb().$type<string[][] | null>(),
  focusAttack: text(),
  focusDefense: text(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** One step of a rotation: the text (moves are written `{Special 2}`) and its sub-points. */
export interface RotationStep {
  text: string;
  bullets: string[];
}

/** A named rotation ("General Rotation") with its steps. */
export interface RotationBlock {
  heading: string;
  steps: RotationStep[];
}

/** A paragraph group of the champion's kit text: a title and its lines. */
export interface KitBlock {
  title: string;
  content: string[];
}

/** Where a tile's explanation comes from: a titled part of the kit and the lines that apply. */
export interface KitSource {
  title: string;
  lines: string[];
}

/** An ability, immunity or reaction as the details show it: icon, the game glossary and its sources. */
export interface KitTile {
  name: string;
  /** Icon file name (`gg-icons/<icon>.svg`). */
  icon: string;
  /** 1 active, 2 passive, 3 both; null when the source does not say. */
  type: number | null;
  glossary: string | null;
  sources: KitSource[];
  /** Set when the tile comes from a synergy rather than the champion's own kit. */
  synergy: { name: string; partners: string[]; description: string } | null;
}

export interface KitChampion {
  name: string;
  slug: string;
}

/** The champion's kit as the source lays it out, text only. */
export interface Kit {
  blocks: KitBlock[];
  abilities: KitTile[];
  immunities: KitTile[];
  /** "Reacts to". */
  reacts: KitTile[];
  /** "Counters these abilities". */
  counterAbilities: KitTile[];
  strongMatchups: KitChampion[];
  strongCounters: KitChampion[];
}

/** One named effect of a relic: an innate, an ability or an attribute, with its text. */
export interface RelicEffect {
  name: string;
  description: string;
  /** Icon file name in the effect icons (`gg-icons/<icon>.svg`); empty for data saved before icons. */
  icon?: string;
}

/** Prestige of a relic at one rarity and rank, at signature 200. Null: the source does not know it yet. */
export interface RelicPrestige {
  stars: number;
  rank: number;
  value: number | null;
}

/** Relics (Statcast and Battlecast): text only, the game art is never stored. */
export const relics = pgTable(
  "relics",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    /** Identifier in the source, kept for updates. */
    sourceId: integer().notNull(),
    name: text().notNull(),
    /** File name of the relic art in the private asset store (`relics/<image>.webp`). */
    image: text(),
    /** "Statcast" or "Battlecast". */
    relicType: text().notNull(),
    /** The class the relic belongs to; null for a relic open to every class. */
    championClass: championClass(),
    /** The champion the relic is modelled on, as the source writes it. */
    striker: text(),
    innate: jsonb().$type<RelicEffect | null>(),
    abilities: jsonb().$type<RelicEffect[]>().notNull().default([]),
    attributes: jsonb().$type<RelicEffect[]>().notNull().default([]),
    /** Rarities (stars) the relic can have. */
    rarities: smallint()
      .array()
      .notNull()
      .default(sql`'{}'::smallint[]`),
    /** The day the relic came out; null when the source does not say. */
    releaseDate: date({ mode: "string" }),
    /** The rarities and ranks the source follows, lowest first. */
    prestige: jsonb().$type<RelicPrestige[]>().notNull().default([]),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("relics_source_unique").on(table.sourceId)],
);

/** The relics recommended for a champion. Position 0 is the first choice, then the alternatives. */
export const championRelics = pgTable(
  "champion_relics",
  {
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    relicId: integer()
      .notNull()
      .references(() => relics.id, { onDelete: "cascade" }),
    position: smallint().notNull(),
    /** The ability and attributes to pick on a Battlecast relic, by name; empty when there is no pick. */
    picks: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
  },
  (table) => [primaryKey({ columns: [table.championId, table.relicId] })],
);

export type Relic = typeof relics.$inferSelect;

/**
 * Synergies of a champion, both the ones it gives and the ones other champions give it, with the
 * champions that take part. One row per synergy and champion; text only.
 */
export const championSynergies = pgTable(
  "champion_synergies",
  {
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    /** Identifier of the synergy in the source. */
    sourceId: integer().notNull(),
    position: smallint().notNull(),
    name: text().notNull(),
    description: text().notNull(),
    /** Names of the champions that have to be on the team. */
    partners: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
  },
  (table) => [primaryKey({ columns: [table.championId, table.sourceId, table.position] })],
);

/**
 * Abilities, immunities and stat focus the details show as tiles: the name as the champions list
 * it, the icon (file name in the private asset store, `gg-icons/<icon>.svg`) and the game's
 * explanation when there is one.
 */
export const gameEffects = pgTable(
  "game_effects",
  {
    /** "ability", "immunity" (named "<Name> Immunity", as in the champion lists), "focus" or "relic-attribute". */
    kind: text().notNull(),
    name: text().notNull(),
    icon: text().notNull(),
    description: text(),
  },
  (table) => [primaryKey({ columns: [table.kind, table.name] })],
);
