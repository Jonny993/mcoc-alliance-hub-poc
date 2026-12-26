import type { ChampionClass, RelicEffect } from "@mcoc/db/schema";
import { championClasses } from "@mcoc/db/schema";

import { slugify } from "../wiki/champions";
import type { GgFileName } from "./source";

/** The files as downloaded, one parsed JSON document each. */
export type GgFiles = Record<GgFileName, unknown>;

export interface StatRecord {
  slug: string;
  attack: number;
  health: number;
  critRate: number;
  critDamage: number;
  armor: number;
  block: number;
  critResist: number;
  physicalResist: number;
  energyResist: number;
}

export interface RelicRecord {
  sourceId: number;
  name: string;
  relicType: string;
  championClass: ChampionClass | null;
  striker: string | null;
  innate: RelicEffect | null;
  abilities: RelicEffect[];
  attributes: RelicEffect[];
  rarities: number[];
}

export interface ChampionRelicRecord {
  slug: string;
  /** Source ids of the recommended relics, first choice first. */
  relicSourceIds: number[];
  /** For a Battlecast first choice: the ability and attributes to pick, by name. */
  picks: string[];
}

/** What the source knows about a champion's kit, used only where the wiki has nothing. */
export interface KitRecord {
  slug: string;
  tags: string[];
  abilities: string[];
}

export interface GgData {
  stats: StatRecord[];
  relics: RelicRecord[];
  championRelics: ChampionRelicRecord[];
  kits: KitRecord[];
}

interface Row {
  [key: string]: unknown;
}

function rows(file: unknown): Row[] {
  const data = (file as { data?: unknown } | null)?.data;
  return Array.isArray(data) ? (data as Row[]) : [];
}

const num = (value: unknown): number => (typeof value === "number" && value > 0 ? value : 0);
const ids = (value: unknown): (string | number)[] =>
  Array.isArray(value) ? (value as (string | number)[]) : [];

/** The game text marks words with <h>, <g> and similar; the data keeps only the words. */
export function plain(text: unknown): string {
  return typeof text === "string"
    ? text
        .replace(/<\/h>/g, ": ")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim()
    : "";
}

/** Source class number (1 cosmic … 6 mystic); anything else, such as 8, is open to every class. */
export function classOf(value: unknown): ChampionClass | null {
  return typeof value === "number" ? (championClasses[value - 1] ?? null) : null;
}

/**
 * Tag ids: S playstyle, A alignment and size, O origin. The others (release year, war and quest
 * tags such as AW, AQ, AP, SC) describe game modes and are not shown.
 */
export function isShownTag(id: string): boolean {
  return /^[SAO]\d+$/.test(id);
}

export function parseGgData(files: GgFiles): GgData {
  const effect = (list: Row[]) => {
    const byId = new Map(list.map((row) => [row.id as number, row]));
    return (id: unknown): RelicEffect | null => {
      const row = byId.get(Number(id));
      return row ? { name: plain(row.name), description: plain(row.desc) } : null;
    };
  };
  const ability = effect(rows(files.relics_abilities));
  const attribute = effect(rows(files.relics_attributes));
  const present = (value: RelicEffect | null): value is RelicEffect => value !== null;

  const relics: RelicRecord[] = rows(files.relics).map((row) => ({
    sourceId: row.id as number,
    name: plain(row.name),
    relicType: plain(row.type) || "Statcast",
    championClass: classOf(row.class),
    striker: plain(row.striker) || null,
    innate: row.innate ? ability(row.innate) : null,
    abilities: ids(row.abilities).map(ability).filter(present),
    attributes: ids(row.attributes).map(attribute).filter(present),
    rarities: ids(row.rarity).map(Number),
  }));

  const abilityNames = new Map(rows(files.abilities).map((r) => [String(r.id), plain(r.name)]));
  const immunityNames = new Map(rows(files.immunities).map((r) => [String(r.id), plain(r.name)]));
  const tagNames = new Map(rows(files.tags).map((r) => [String(r.id), plain(r.tag)]));

  const stats: StatRecord[] = [];
  const championRelics: ChampionRelicRecord[] = [];
  const kits: KitRecord[] = [];
  const relicById = new Map(relics.map((relic) => [relic.sourceId, relic]));

  for (const row of rows(files.champions)) {
    const slug = slugify(plain(row.name));
    if (!slug) continue;
    stats.push({
      slug,
      attack: num(row.attack),
      health: num(row.health),
      critRate: num(row.critrate),
      critDamage: num(row.critdamage),
      armor: num(row.armor),
      block: num(row.block),
      critResist: num(row.critresist),
      physicalResist: num(row.physicalresist),
      energyResist: num(row.energyresist),
    });

    const relicIds = [row.relic, ...ids(row.alt_relics)]
      .map(Number)
      .filter((id, index, all) => id > 0 && relicById.has(id) && all.indexOf(id) === index);
    if (relicIds.length > 0) {
      // A Battlecast comes with the ability and attributes to pick: [ability, attribute, attribute].
      const first = relicById.get(relicIds[0] as number);
      const runes = ids(row.runes).map(Number);
      const picks: string[] = [];
      if (first?.relicType === "Battlecast" && runes.length === 3) {
        const [abilityPick, ...attributePicks] = runes as [number, number, number];
        // The ability is the 1-based position among the relic's own abilities; attributes are ids.
        const names = [
          first.abilities[abilityPick - 1]?.name,
          ...attributePicks.map((id) => attribute(id)?.name),
        ];
        picks.push(...names.filter((name): name is string => Boolean(name)));
      }
      championRelics.push({ slug, relicSourceIds: relicIds, picks });
    }

    const unique = (list: (string | undefined)[]) => [
      ...new Set(list.filter((name): name is string => Boolean(name))),
    ];
    kits.push({
      slug,
      tags: unique(
        ids(row.tags).map((id) => (isShownTag(String(id)) ? tagNames.get(String(id)) : undefined)),
      ),
      abilities: unique([
        ...ids(row.ability).map((id) => abilityNames.get(String(id))),
        ...ids(row.immune).map((id) => {
          const name = immunityNames.get(String(id));
          return name ? `${name} Immunity` : undefined;
        }),
      ]),
    });
  }

  return { stats, relics, championRelics, kits };
}
