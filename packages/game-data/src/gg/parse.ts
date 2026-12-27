import type {
  ChampionClass,
  Kit,
  KitBlock,
  KitChampion,
  KitTile,
  RelicEffect,
  RelicPrestige,
  RotationBlock,
} from "@mcoc/db/schema";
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
  kit: Kit | null;
  howToPlay: RotationBlock[] | null;
  hits: string[][] | null;
  /** Tower rating (30, 35 or 40). */
  tower: number | null;
  focusAttack: string | null;
  focusDefense: string | null;
}

export interface RelicRecord {
  sourceId: number;
  name: string;
  /** File name of the art in the asset store (`relics/<image>.webp`). */
  image: string | null;
  relicType: string;
  championClass: ChampionClass | null;
  striker: string | null;
  innate: RelicEffect | null;
  abilities: RelicEffect[];
  attributes: RelicEffect[];
  rarities: number[];
  /** ISO day (`2025-08-13`). */
  releaseDate: string | null;
  prestige: RelicPrestige[];
}

export interface ChampionRelicRecord {
  slug: string;
  /** Source ids of the recommended relics, first choice first. */
  relicSourceIds: number[];
  /** For a Battlecast first choice: the ability and attributes to pick, by name. */
  /** The picks of each relic, in the order of `relicSourceIds` (empty for a Statcast). */
  picks: string[][];
}

/** What the source knows about a champion's kit, used only where the wiki has nothing. */
export interface KitRecord {
  slug: string;
  tags: string[];
  abilities: string[];
}

export interface SynergyRecord {
  slug: string;
  sourceId: number;
  position: number;
  name: string;
  /** One line per champion the synergy talks about. */
  description: string;
  /** Names of the champions that have to be on the team with this one. */
  partners: string[];
}

export interface EffectRecord {
  kind: "ability" | "immunity" | "focus" | "relic-attribute";
  name: string;
  /** Icon file name, without extension (`gg-icons/<icon>.svg`). */
  icon: string;
  description: string | null;
}

/** Icons of the stat rows; the source names them by what they look like. */
export const STAT_ICONS = {
  attack: "attackstat",
  health: "health",
  critRate: "precision",
  critDamage: "cruelty",
  armor: "armor",
  block: "protection",
  critResist: "resistance",
  physicalResist: "physicalresist",
  energyResist: "energyresist",
  tower: "tower",
} as const;

export interface GgData {
  effects: EffectRecord[];
  synergies: SynergyRecord[];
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
        .replace(/^<h>(.*?)<\/h>\s*/, "$1: ")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim()
    : "";
}

/** Synergy text: one `<g>` block per champion, kept as separate lines. */
function synergyText(text: unknown): string {
  return typeof text === "string" ? text.split(/<\/g>/).map(plain).filter(Boolean).join("\n") : "";
}

/** The source writes days as month/day/year ("8/13/2025"); anything else is no date. */
export function isoDay(value: unknown): string | null {
  const [, month, day, year] =
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(typeof value === "string" ? value.trim() : "") ?? [];
  if (!month || !day || !year) return null;
  const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  // A day that does not exist rolls over to another one.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(iso) ? iso : null;
}

/**
 * Prestige of a relic from its `pi_<stars><rank>` columns (`pi_72`: 7★ rank 2), at signature 200.
 * The source writes 0 for a value nobody has reported yet.
 */
export function relicPrestige(row: Record<string, unknown>): RelicPrestige[] {
  return Object.entries(row)
    .flatMap(([key, value]) => {
      const [, stars, rank] = /^pi_(\d)(\d)$/.exec(key) ?? [];
      return stars && rank
        ? [{ stars: Number(stars), rank: Number(rank), value: num(value) || null }]
        : [];
    })
    .sort((a, b) => a.stars - b.stars || a.rank - b.rank);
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

/** The names of the attacks the hits are listed for, in the source's order. */
export const HIT_LABELS = ["M1", "L1", "L2", "L3", "L4", "M2", "H"] as const;

/**
 * Reads a "how to play" page: headings, numbered steps and bullet lines. A move such as
 * `<cmd class="sp-2">Special 2</cmd>` becomes `{Special 2}`. Returns null when nothing is there.
 */
export function parseHowToPlay(html: string): RotationBlock[] | null {
  const blocks: RotationBlock[] = [];
  let step: { text: string; bullets: string[] } | null = null;
  let bullet = false;
  let current: string[] = [];
  const flush = () => {
    const text = current.join("").replace(/\s+/g, " ").trim();
    current = [];
    if (!text || !step) return;
    if (bullet) step.bullets.push(text);
    else step.text = `${step.text} ${text}`.trim();
  };
  for (const match of html.matchAll(/<(\/?)([a-z]+)([^>]*)>|([^<]+)/g)) {
    const [, closing, tag, attrs, text] = match;
    if (text !== undefined) {
      current.push(text.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'"));
      continue;
    }
    if (tag === "h" && !closing) {
      flush();
      step = null;
      current = [];
      blocks.push({ heading: "", steps: [] });
      bullet = false;
      continue;
    }
    if (tag === "h" && closing) {
      const heading = current.join("").replace(/\s+/g, " ").trim();
      current = [];
      const last = blocks.at(-1);
      if (last) last.heading = heading;
      continue;
    }
    if (tag === "cmd") {
      current.push(closing ? "}" : "{");
      continue;
    }
    if (tag === "li" && !closing) {
      flush();
      step = { text: "", bullets: [] };
      blocks.at(-1)?.steps.push(step);
      bullet = false;
      continue;
    }
    if (tag === "li" && closing) {
      flush();
      step = null;
      continue;
    }
    if (tag === "p") {
      flush();
      bullet = !closing && /bullet/.test(attrs ?? "");
      continue;
    }
  }
  const result = blocks.filter((block) => block.steps.length > 0);
  return result.length > 0 ? result : null;
}

/** Hits of the basic attacks: only the first seven lists, the special attacks are left out. */
function hitsOf(value: unknown): string[][] | null {
  if (!Array.isArray(value)) return null;
  const lists = (value as unknown[])
    .slice(0, HIT_LABELS.length)
    .map((entry) =>
      Array.isArray(entry)
        ? (entry as unknown[]).filter((hit): hit is string => typeof hit === "string")
        : [],
    );
  return lists.some((list) => list.length > 0) ? lists : null;
}

export function parseGgData(
  files: GgFiles,
  howToPlayHtml: Record<string, string> = {},
  kitFiles: Record<string, unknown> = {},
): GgData {
  const effect = (list: Row[]) => {
    const byId = new Map(list.map((row) => [row.id as number, row]));
    return (id: unknown): RelicEffect | null => {
      const row = byId.get(Number(id));
      return row
        ? { name: plain(row.name), description: plain(row.desc), icon: plain(row.icon) }
        : null;
    };
  };
  const ability = effect(rows(files.relics_abilities));
  const attribute = effect(rows(files.relics_attributes));
  const present = (value: RelicEffect | null): value is RelicEffect => value !== null;

  const relics: RelicRecord[] = rows(files.relics).map((row) => ({
    sourceId: row.id as number,
    name: plain(row.name),
    image: typeof row.image === "string" && row.image ? row.image : null,
    relicType: plain(row.type) || "Statcast",
    championClass: classOf(row.class),
    striker: plain(row.striker) || null,
    innate: row.innate ? ability(row.innate) : null,
    abilities: ids(row.abilities).map(ability).filter(present),
    attributes: ids(row.attributes).map(attribute).filter(present),
    rarities: ids(row.rarity).map(Number),
    releaseDate: isoDay(row.date),
    prestige: relicPrestige(row),
  }));

  const abilityNames = new Map(rows(files.abilities).map((r) => [String(r.id), plain(r.name)]));
  const immunityNames = new Map(rows(files.immunities).map((r) => [String(r.id), plain(r.name)]));
  const tagNames = new Map(rows(files.tags).map((r) => [String(r.id), plain(r.tag)]));

  const focusNames = new Map(rows(files.focus).map((r) => [Number(r.id), plain(r.name)]));
  const synergyRows = new Map(rows(files.synergies).map((r) => [String(r.id), r]));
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
      kit: null,
      howToPlay: howToPlayHtml[String(row.image)]
        ? parseHowToPlay(howToPlayHtml[String(row.image)] as string)
        : null,
      hits: hitsOf(row.hits),
      tower: num(row.tower) || null,
      focusAttack: focusNames.get(Number(row.focus_attack)) ?? null,
      focusDefense: focusNames.get(Number(row.focus_defense)) ?? null,
    });

    // The primary relic and its runes, then each alternative with its own runes.
    const pairs = [
      { id: Number(row.relic), runes: ids(row.runes).map(Number) },
      ...ids(row.alt_relics).map((id, index) => ({
        id: Number(id),
        runes: ids((row.alt_runes as unknown[] | undefined)?.[index]).map(Number),
      })),
    ].filter(
      (pair, index, all) =>
        pair.id > 0 &&
        relicById.has(pair.id) &&
        all.findIndex((other) => other.id === pair.id) === index,
    );
    if (pairs.length > 0) {
      // A Battlecast comes with the ability and attributes to pick: [ability, attribute, attribute].
      const picks = pairs.map(({ id, runes }): string[] => {
        const relic = relicById.get(id);
        if (relic?.relicType !== "Battlecast" || runes.length !== 3) return [];
        const [abilityPick, ...attributePicks] = runes as [number, number, number];
        // The ability is the 0-based position among the relic's own abilities; attributes are ids.
        return [
          relic.abilities[abilityPick]?.name,
          ...attributePicks.map((attributeId) => attribute(attributeId)?.name),
        ].filter((name): name is string => Boolean(name));
      });
      championRelics.push({ slug, relicSourceIds: pairs.map((pair) => pair.id), picks });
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

  // Synergies: what a champion lists, and what other champions list that includes it.
  const all = rows(files.champions);
  const nameById = new Map(all.map((row) => [Number(row.id), plain(row.name)]));
  const synergies: SynergyRecord[] = [];
  for (const row of all) {
    const slug = slugify(plain(row.name));
    const maps = ids(row.synergy_map);
    const groups = Array.isArray(row.synergy) ? (row.synergy as unknown[]) : [];
    maps.forEach((mapId, index) => {
      const synergy = synergyRows.get(String(mapId));
      if (!synergy) return;
      const partnerIds = ids(groups[index]).map(Number);
      const own = {
        sourceId: Number(synergy.id),
        name: plain(synergy.name),
        description: synergyText(synergy.desc),
      };
      synergies.push({
        slug,
        ...own,
        position: synergies.filter((s) => s.slug === slug).length,
        partners: partnerIds.flatMap((id) => nameById.get(id) ?? []),
      });
      // The same synergy is shown on every champion it names, unless it is a solo effect.
      if (synergy.solo) return;
      for (const id of partnerIds) {
        const partner = all.find((candidate) => Number(candidate.id) === id);
        if (!partner) continue;
        const partnerSlug = slugify(plain(partner.name));
        synergies.push({
          slug: partnerSlug,
          ...own,
          position: synergies.filter((s) => s.slug === partnerSlug).length,
          partners: [plain(row.name)],
        });
      }
    });
  }

  // The kit: the champion's own text, and the tiles that point into it.
  const abilityRows = new Map(rows(files.abilities).map((r) => [String(r.id), r]));
  const immunityRows = new Map(rows(files.immunities).map((r) => [String(r.id), r]));
  const glossaryByName = new Map(
    rows(files.abilities).map((r) => [plain(r.name), plain(r.glossary) || null]),
  );
  const statBySlug = new Map(stats.map((stat) => [stat.slug, stat]));
  const championRef = (id: unknown): KitChampion[] => {
    const name = nameById.get(Number(id));
    return name ? [{ name, slug: slugify(name) }] : [];
  };

  for (const row of all) {
    const image = String(row.image);
    const slug = slugify(plain(row.name));
    const stat = statBySlug.get(slug);
    const file = kitFiles[image] as { abilities?: unknown } | undefined;
    if (!stat || !Array.isArray(file?.abilities)) continue;
    const blocks: KitBlock[] = (file.abilities as Row[]).map((block) => ({
      title: plain(block.title),
      content: ids(block.content).map((line) => plain(line)),
    }));
    const sourcesOf = (map: unknown): KitTile["sources"] =>
      ids(map).flatMap((entry) => {
        const ref = entry as unknown as { t?: number; c?: number[] };
        const block = blocks[(ref.t ?? 0) - 1];
        if (!block) return [];
        const lines = (ref.c ?? []).flatMap((index) => block.content[index - 1] ?? []);
        return [{ title: block.title, lines }];
      });
    const mapOf = (value: unknown, index: number): unknown =>
      Array.isArray(value) ? value[index] : undefined;
    const ownSynergies = synergies.filter((entry) => entry.slug === slug);
    const synergyOf = (id: unknown): KitTile["synergy"] => {
      const found = ownSynergies.find((entry) => entry.sourceId === Number(id));
      return found
        ? { name: found.name, partners: found.partners, description: found.description }
        : null;
    };
    const tile = (
      source: Row | undefined,
      glossary: string | null,
      map: unknown,
      type: unknown,
      synergy: KitTile["synergy"],
    ): KitTile[] => {
      if (!source || source.hidden || !plain(source.class)) return [];
      return [
        {
          name: plain(source.name),
          icon: plain(source.class),
          type: Array.isArray(type) && typeof type[0] === "number" ? type[0] : null,
          glossary,
          sources: sourcesOf(map),
          synergy,
        },
      ];
    };
    const abilityTiles = (list: unknown, maps: unknown, types: unknown, synergyMaps?: unknown) =>
      ids(list).flatMap((id, index) => {
        const source = abilityRows.get(String(id));
        return tile(
          source,
          glossaryByName.get(plain(source?.name)) ?? null,
          synergyMaps ? undefined : mapOf(maps, index),
          mapOf(types, index),
          synergyMaps ? synergyOf(mapOf(synergyMaps, index)) : null,
        );
      });
    const immuneTiles = (list: unknown, maps: unknown, synergyMaps?: unknown) =>
      ids(list).flatMap((id, index) => {
        const source = immunityRows.get(String(id));
        return tile(
          source,
          glossaryByName.get(plain(source?.name)) ?? null,
          synergyMaps ? undefined : mapOf(maps, index),
          undefined,
          synergyMaps ? synergyOf(mapOf(synergyMaps, index)) : null,
        );
      });

    stat.kit = {
      blocks,
      abilities: [
        ...abilityTiles(row.ability, row.ability_map, row.ability_type),
        ...abilityTiles(
          row.synergy_ability,
          undefined,
          row.synergy_ability_type,
          row.synergy_ability_map,
        ),
      ],
      immunities: [
        ...immuneTiles(row.immune, row.immune_map),
        ...immuneTiles(row.synergy_immune, undefined, row.synergy_immune_map),
      ],
      reacts: immuneTiles(row.react, row.react_map),
      counterAbilities: [
        ...abilityTiles(row.xability, row.xability_map, undefined),
        ...abilityTiles(row.synergy_xability, undefined, undefined, row.synergy_xability_map),
      ],
      strongMatchups: ids(row.xchampion).flatMap(championRef),
      strongCounters: ids(row.counters).flatMap(championRef),
    };
  }

  const effects: EffectRecord[] = [
    ...rows(files.abilities).map((row) => ({
      kind: "ability" as const,
      name: plain(row.name),
      icon: plain(row.class),
      description: plain(row.glossary) || null,
    })),
    ...rows(files.immunities).map((row) => ({
      kind: "immunity" as const,
      name: `${plain(row.name)} Immunity`,
      icon: plain(row.class),
      description: null,
    })),
    // The attributes a Battlecast can pick: a champion's pick may not be among the relic's own.
    ...rows(files.relics_attributes).map((row) => ({
      kind: "relic-attribute" as const,
      name: plain(row.name),
      icon: plain(row.icon),
      description: plain(row.desc) || null,
    })),
    ...rows(files.focus).map((row) => ({
      kind: "focus" as const,
      name: plain(row.name),
      icon: plain(row.class),
      description: null,
    })),
  ].filter((effect) => effect.name && effect.icon);
  // The first entry of a name wins (the immunity list repeats a name for its variants).
  const unique = [...new Map(effects.map((e) => [`${e.kind}|${e.name}`, e])).values()];

  return { stats, relics, championRelics, kits, synergies, effects: unique };
}
